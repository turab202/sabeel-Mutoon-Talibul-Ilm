import { and, count, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

const COURSE_STATUSES = ['active', 'completed', 'upcoming'];

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;
    const body = await request.json();
    const { status, orderIndex, progressPercent, completedLessons, totalLessons, teacherId, isAssigned } = body ?? {};

    if (status !== undefined && (typeof status !== 'string' || !COURSE_STATUSES.includes(status))) {
      throw new ApiError(400, 'status must be active, completed, or upcoming');
    }
    if (orderIndex !== undefined && (!Number.isInteger(orderIndex) || orderIndex < 0)) {
      throw new ApiError(400, 'orderIndex must be a non-negative integer');
    }
    if (progressPercent !== undefined && (!Number.isInteger(progressPercent) || progressPercent < 0 || progressPercent > 100)) {
      throw new ApiError(400, 'progressPercent must be between 0 and 100');
    }
    if (completedLessons !== undefined && (!Number.isInteger(completedLessons) || completedLessons < 0)) {
      throw new ApiError(400, 'completedLessons must be a non-negative integer');
    }
    if (totalLessons !== undefined && (!Number.isInteger(totalLessons) || totalLessons < 0)) {
      throw new ApiError(400, 'totalLessons must be a non-negative integer');
    }
    if (isAssigned !== undefined && typeof isAssigned !== 'boolean') {
      throw new ApiError(400, 'isAssigned must be a boolean');
    }
    if (teacherId !== undefined && teacherId !== null && typeof teacherId !== 'string') {
      throw new ApiError(400, 'teacherId must be a teacher ID or null');
    }

    const [course] = await db.select().from(schema.courses).where(eq(schema.courses.id, id)).limit(1);
    if (!course) throw new ApiError(404, 'Batch curriculum entry not found.');

    if (teacherId) {
      const [activeTeacher] = await db.select({ id: schema.teacherProfiles.id })
        .from(schema.teacherProfiles)
        .innerJoin(schema.users, eq(schema.teacherProfiles.id, schema.users.id))
        .where(and(eq(schema.teacherProfiles.id, teacherId), eq(schema.users.isActive, true)))
        .limit(1);
      if (!activeTeacher) throw new ApiError(400, 'Select an active teacher account.');
      const [assignment] = await db.select({ teacherId: schema.teacherBatchAssignments.teacherId })
        .from(schema.teacherBatchAssignments)
        .where(and(
          eq(schema.teacherBatchAssignments.teacherId, teacherId),
          eq(schema.teacherBatchAssignments.batchId, course.batchId),
        ))
        .limit(1);
      if (!assignment) throw new ApiError(400, 'Assign this teacher to the batch before selecting them for its course.');
    }

    const changes: Partial<typeof schema.courses.$inferInsert> = { updatedAt: new Date() };
    if (status !== undefined) changes.status = status;
    if (orderIndex !== undefined) changes.orderIndex = orderIndex;
    if (progressPercent !== undefined) changes.progressPercent = progressPercent;
    if (completedLessons !== undefined) changes.completedLessons = completedLessons;
    if (totalLessons !== undefined) changes.totalLessons = totalLessons;
    if (teacherId !== undefined) changes.teacherId = teacherId;
    if (isAssigned !== undefined) changes.isAssigned = isAssigned;

    const [updated] = await db.update(schema.courses).set(changes)
      .where(eq(schema.courses.id, id)).returning();
    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'update',
      resourceType: 'batch_curriculum',
      resourceId: id,
      payload: { status, orderIndex, progressPercent, completedLessons, totalLessons, teacherId, isAssigned },
    });
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;
    const [existing] = await db.select({
      id: schema.courses.id,
      batchId: schema.courses.batchId,
      mutoonId: schema.courses.mutoonId,
    }).from(schema.courses).where(eq(schema.courses.id, id)).limit(1);
    if (!existing) throw new ApiError(404, 'Batch curriculum entry not found.');

    const dependencies = await Promise.all([
      db.select({ value: count() }).from(schema.assignments).where(eq(schema.assignments.courseId, id)),
      db.select({ value: count() }).from(schema.weeklyPortionPacks).where(eq(schema.weeklyPortionPacks.courseId, id)),
      db.select({ value: count() }).from(schema.studySchedules).where(eq(schema.studySchedules.courseId, id)),
      db.select({ value: count() }).from(schema.studentResultRecords).where(eq(schema.studentResultRecords.courseId, id)),
      db.select({ value: count() }).from(schema.weeklyResultRecords).where(eq(schema.weeklyResultRecords.courseId, id)),
    ]);
    const protectedRecords = dependencies.reduce((total, [row]) => total + Number(row?.value ?? 0), 0);
    if (protectedRecords > 0) {
      throw new ApiError(409, 'This Mutoon has learning or academic records in this batch. Deactivate it to preserve that history.');
    }

    const [course] = await db.update(schema.courses)
      .set({ isAssigned: false, updatedAt: new Date() })
      .where(eq(schema.courses.id, id))
      .returning({ id: schema.courses.id, batchId: schema.courses.batchId, mutoonId: schema.courses.mutoonId });
    if (!course) throw new ApiError(404, 'Batch curriculum entry not found.');
    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'remove',
      resourceType: 'batch_curriculum',
      resourceId: id,
      payload: { batchId: course.batchId, mutoonId: course.mutoonId },
    });
    return ok({ removed: true, preserved: true });
  } catch (error) {
    return err(error);
  }
}
