import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

const SORT_VALUES = new Set(['name_asc', 'name_desc', 'progress_desc', 'progress_asc', 'streak_desc', 'streak_asc', 'submitted_desc']);
const PERFORMANCE_VALUES = new Set(['all', 'needs_attention', 'excellent', 'inactive']);

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');

    // Batch scope comes from live teacher_batch_assignments rows.
    const assigned = await db
      .select({ batchId: schema.teacherBatchAssignments.batchId })
      .from(schema.teacherBatchAssignments)
      .where(eq(schema.teacherBatchAssignments.teacherId, user.sub));
    const batchIds = [...new Set(assigned.map((row) => row.batchId))];
    if (batchIds.length === 0) {
      return ok({ students: [], batches: [], summary: { totalStudents: 0, averageProgress: 0, needsAttention: 0, activeStreaks: 0 }, pagination: { page: 1, pageSize: 15, total: 0, totalPages: 0 } });
    }

    const url = new URL(request.url);
    const batchId = url.searchParams.get('batchId') ?? 'all';
    if (batchId !== 'all' && !batchIds.includes(batchId)) {
      throw new ApiError(403, 'Batch is not assigned to this teacher');
    }
    const selectedBatchIds = batchId === 'all' ? batchIds : [batchId];

    const search = url.searchParams.get('search')?.trim() ?? '';
    const performance = url.searchParams.get('performance') ?? 'all';
    if (!PERFORMANCE_VALUES.has(performance)) throw new ApiError(400, 'Invalid performance filter');
    const sort = url.searchParams.get('sort') ?? 'name_asc';
    if (!SORT_VALUES.has(sort)) throw new ApiError(400, 'Invalid sort option');
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(10, Number(url.searchParams.get('pageSize') ?? 15) || 15));

    const profiles = schema.studentProfiles;
    const progressExpr = sql`CASE WHEN ${profiles.totalAssigned} > 0 THEN (${profiles.completedAssignments}::double precision / ${profiles.totalAssigned}::double precision * 100) ELSE 0 END`;

    const buildFilters = () => [
      inArray(profiles.batchId, selectedBatchIds),
      search ? ilike(schema.users.fullName, `%${search}%`) : undefined,
      performance === 'needs_attention'
        ? or(sql`${profiles.dailyThathbeetStreak} <= 0`, sql`${progressExpr} < 50`)
        : performance === 'excellent' ? sql`${progressExpr} >= 80`
        : performance === 'inactive' ? sql`${profiles.dailyThathbeetStreak} <= 0`
        : undefined,
    ].filter(Boolean);

    const submittedCount = db
      .select({
        studentId: schema.audioSubmissions.studentId,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.audioSubmissions)
      .where(eq(schema.audioSubmissions.status, 'submitted'))
      .groupBy(schema.audioSubmissions.studentId)
      .as('submitted_counts');

    const order =
      sort === 'name_desc' ? desc(schema.users.fullName)
      : sort === 'progress_desc' ? desc(progressExpr)
      : sort === 'progress_asc' ? asc(progressExpr)
      : sort === 'streak_desc' ? desc(profiles.dailyThathbeetStreak)
      : sort === 'streak_asc' ? asc(profiles.dailyThathbeetStreak)
      : sort === 'submitted_desc' ? desc(sql`coalesce(${submittedCount.count}, 0)`)
      : asc(schema.users.fullName);

    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(profiles)
      .innerJoin(schema.users, eq(profiles.id, schema.users.id))
      .where(and(...buildFilters()));
    const total = countRow?.count ?? 0;
    const totalPages = Math.ceil(total / pageSize);
    const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
    const pageOffset = (safePage - 1) * pageSize;

    const rows = await db
      .select({
        id: profiles.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        batchId: profiles.batchId,
        batchCode: schema.batches.code,
        batchName: schema.batches.name,
        timeZone: profiles.timeZone,
        status: profiles.status,
        completedAssignments: profiles.completedAssignments,
        totalAssigned: profiles.totalAssigned,
        dailyThathbeetStreak: profiles.dailyThathbeetStreak,
        submittedCount: sql<number>`coalesce(${submittedCount.count}, 0)::int`,
      })
      .from(profiles)
      .innerJoin(schema.users, eq(profiles.id, schema.users.id))
      .innerJoin(schema.batches, eq(profiles.batchId, schema.batches.id))
      .leftJoin(submittedCount, eq(submittedCount.studentId, profiles.id))
      .where(and(...buildFilters()))
      .orderBy(order)
      .limit(pageSize)
      .offset(pageOffset);

    const students = rows.map((row) => ({
      ...row,
      progressPercentage: row.totalAssigned > 0 ? Math.round((row.completedAssignments / row.totalAssigned) * 100) : 0,
    }));

    const [summary] = await db
      .select({
        totalStudents: sql<number>`count(*)::int`,
        averageProgress: sql<number>`coalesce(round(avg(${progressExpr})), 0)::int`,
        needsAttention: sql<number>`count(*) filter (where ${profiles.dailyThathbeetStreak} <= 0 or ${progressExpr} < 50)::int`,
        activeStreaks: sql<number>`count(*) filter (where ${profiles.dailyThathbeetStreak} > 0)::int`,
      })
      .from(profiles)
      .innerJoin(schema.users, eq(profiles.id, schema.users.id))
      .where(and(...buildFilters()));

    const batches = await db
      .select({ id: schema.batches.id, code: schema.batches.code, name: schema.batches.name })
      .from(schema.batches)
      .where(inArray(schema.batches.id, batchIds))
      .orderBy(asc(schema.batches.code));

    return ok({
      students,
      batches,
      summary: summary ?? { totalStudents: 0, averageProgress: 0, needsAttention: 0, activeStreaks: 0 },
      pagination: { page: safePage, pageSize, total, totalPages },
    });
  } catch (error) {
    return err(error);
  }
}
