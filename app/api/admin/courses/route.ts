import { and, asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

const COURSE_STATUSES = ['active', 'completed', 'upcoming'];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const rows = await db
      .select()
      .from(schema.courses)
      .where(
        batchIdFilter
          ? and(eq(schema.courses.batchId, batchIdFilter), eq(schema.courses.isAssigned, true))
          : eq(schema.courses.isAssigned, true),
      )
      .orderBy(asc(schema.courses.batchId), asc(schema.courses.orderIndex), asc(schema.courses.createdAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { batchId, mutoonId, teacherId, status, orderIndex } = body ?? {};

    if (!batchId || !mutoonId || !status) {
      throw new ApiError(400, 'Missing required fields');
    }
    if (!COURSE_STATUSES.includes(status)) {
      throw new ApiError(400, 'status must be active, completed, or upcoming');
    }
    if (orderIndex !== undefined && (!Number.isInteger(orderIndex) || orderIndex < 0)) {
      throw new ApiError(400, 'orderIndex must be a non-negative integer');
    }

    const [existing] = await db.select().from(schema.courses).where(
      and(eq(schema.courses.batchId, batchId), eq(schema.courses.mutoonId, mutoonId)),
    ).limit(1);
    if (existing) {
      if (existing.isAssigned) {
        throw new ApiError(409, 'This Mutoon is already assigned to this batch.');
      }
      const [reactivated] = await db.update(schema.courses)
        .set({ isAssigned: true, updatedAt: new Date() })
        .where(eq(schema.courses.id, existing.id))
        .returning();
      await writeAuditLog({
        actorId: user.sub,
        actorRole: user.role,
        action: 'assign',
        resourceType: 'batch_curriculum',
        resourceId: existing.id,
        payload: { batchId, mutoonId, reactivated: true },
      });
      return ok(reactivated, 200);
    }

    const [book] = await db.select({
      id: schema.mutoonBooks.id,
      title: schema.mutoonBooks.title,
      arabicTitle: schema.mutoonBooks.arabicTitle,
      isActive: schema.mutoonBooks.isActive,
    }).from(schema.mutoonBooks).where(eq(schema.mutoonBooks.id, mutoonId)).limit(1);
    if (!book) throw new ApiError(404, 'Mutoon not found.');
    if (!book.isActive) throw new ApiError(409, 'Activate this Mutoon before assigning it.');

    if (teacherId) {
      const [assignment] = await db.select({ teacherId: schema.teacherBatchAssignments.teacherId })
        .from(schema.teacherBatchAssignments)
        .where(and(
          eq(schema.teacherBatchAssignments.teacherId, teacherId),
          eq(schema.teacherBatchAssignments.batchId, batchId),
        ))
        .limit(1);
      if (!assignment) throw new ApiError(400, 'Assign this teacher to the batch before selecting them for its course.');
    }

    try {
      const [row] = await db
        .insert(schema.courses)
        .values({
          batchId,
          mutoonId,
          teacherId: teacherId ?? null,
          title: book.title,
          arabicTitle: book.arabicTitle,
          status,
          orderIndex: orderIndex ?? 0,
        })
        .returning();
      await writeAuditLog({
        actorId: user.sub,
        actorRole: user.role,
        action: 'assign',
        resourceType: 'batch_curriculum',
        resourceId: row.id,
        payload: { batchId, mutoonId },
      });
      return ok(row, 201);
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : '';
      if (msg.includes('courses_batch_mutoon_unique') || msg.includes('duplicate')) {
        throw new ApiError(409, 'A course for this batch and mutoon already exists');
      }
      throw dbErr;
    }
  } catch (error) {
    return err(error);
  }
}
