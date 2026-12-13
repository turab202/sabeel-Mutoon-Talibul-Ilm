import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const weekFilter = searchParams.get('weekNumber');
    const statusFilter = searchParams.get('status');
    const batchIds = batchIdFilter ? (ids.includes(batchIdFilter) ? [batchIdFilter] : []) : ids;
    if (batchIds.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.weeklyResultRecords)
      .where(
        and(
          inArray(schema.weeklyResultRecords.batchId, batchIds),
          weekFilter ? eq(schema.weeklyResultRecords.weekNumber, parseInt(weekFilter)) : undefined,
          statusFilter ? eq(schema.weeklyResultRecords.status, statusFilter) : undefined,
        ),
      )
      .orderBy(desc(schema.weeklyResultRecords.weekNumber));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const body = await request.json();
    const { studentId, batchId, courseId, mutoonTitle, weekNumber, weekLabel,
      dailyThathbeetMax, newMemorizationMax, liveRecitalMax, weeklyMax,
      dailyThathbeetScore, newMemorizationScore, liveRecitalScore,
      weeklyThathbeetScore, weeklyThathbeetMax, recitalAttended, teacherFeedback, weeklyTotal } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!studentId || !courseId || !mutoonTitle || !weekNumber || !weekLabel ||
        dailyThathbeetMax === undefined || newMemorizationMax === undefined ||
        liveRecitalMax === undefined || weeklyMax === undefined || weeklyTotal === undefined) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [row] = await db
      .insert(schema.weeklyResultRecords)
      .values({
        studentId, batchId, courseId, mutoonTitle,
        weekNumber: parseInt(weekNumber), weekLabel,
        dailyThathbeetScore: String(dailyThathbeetScore ?? 0),
        dailyThathbeetMax: String(dailyThathbeetMax),
        newMemorizationScore: String(newMemorizationScore ?? 0),
        newMemorizationMax: String(newMemorizationMax),
        weeklyThathbeetScore: weeklyThathbeetScore !== undefined ? String(weeklyThathbeetScore) : null,
        weeklyThathbeetMax: weeklyThathbeetMax !== undefined ? String(weeklyThathbeetMax) : null,
        liveRecitalScore: String(liveRecitalScore ?? 0),
        liveRecitalMax: String(liveRecitalMax),
        recitalAttended: recitalAttended ?? false,
        weeklyTotal: String(weeklyTotal), weeklyMax: String(weeklyMax),
        teacherFeedback: teacherFeedback ?? '',
        status: 'draft',
      })
      .onConflictDoUpdate({
        target: [schema.weeklyResultRecords.studentId, schema.weeklyResultRecords.courseId, schema.weeklyResultRecords.weekNumber],
        set: {
          dailyThathbeetScore: String(dailyThathbeetScore ?? 0),
          newMemorizationScore: String(newMemorizationScore ?? 0),
          liveRecitalScore: String(liveRecitalScore ?? 0),
          weeklyThathbeetScore: weeklyThathbeetScore !== undefined ? String(weeklyThathbeetScore) : null,
          recitalAttended: recitalAttended ?? false,
          weeklyTotal: String(weeklyTotal), teacherFeedback: teacherFeedback ?? '',
        },
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
