import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { getTeacherProtectedRecordCounts } from '@/lib/teacher-safety';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [row] = await db
      .select({
        id: schema.teacherProfiles.id,
        title: schema.teacherProfiles.title,
        timeZone: schema.teacherProfiles.timeZone,
        focusDisciplines: schema.teacherProfiles.focusDisciplines,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
      })
      .from(schema.teacherProfiles)
      .innerJoin(schema.users, eq(schema.teacherProfiles.id, schema.users.id))
      .where(eq(schema.teacherProfiles.id, id))
      .limit(1);

    if (!row) throw new ApiError(404, 'Teacher not found');

    const assignments = await db
      .select({ batchId: schema.teacherBatchAssignments.batchId })
      .from(schema.teacherBatchAssignments)
      .where(eq(schema.teacherBatchAssignments.teacherId, id));

    const protectedCounts = await getTeacherProtectedRecordCounts([id]);
    return ok({
      ...row,
      batchIds: assignments.map((a) => a.batchId),
      protectedRecordCount: protectedCounts.get(id) ?? 0,
    });
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { fullName, title, timeZone, focusDisciplines, isActive } = body ?? {};

    if (fullName !== undefined && (typeof fullName !== 'string' || !fullName.trim())) {
      throw new ApiError(400, 'fullName must not be empty');
    }
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      throw new ApiError(400, 'title must not be empty');
    }
    if (timeZone !== undefined && (typeof timeZone !== 'string' || !timeZone.trim())) {
      throw new ApiError(400, 'timeZone must not be empty');
    }
    if (focusDisciplines !== undefined && (!Array.isArray(focusDisciplines) || focusDisciplines.some((value: unknown) => typeof value !== 'string'))) {
      throw new ApiError(400, 'focusDisciplines must be an array of strings');
    }
    if (isActive !== undefined && typeof isActive !== 'boolean') {
      throw new ApiError(400, 'isActive must be a boolean');
    }

    if (fullName !== undefined) {
      await db.update(schema.users).set({ fullName: fullName.trim(), updatedAt: new Date() }).where(eq(schema.users.id, id));
    }
    if (isActive !== undefined) {
      await db.update(schema.users).set({ isActive, updatedAt: new Date() }).where(eq(schema.users.id, id));
      if (!isActive) {
        await db.delete(schema.refreshTokens).where(eq(schema.refreshTokens.userId, id));
        await db.delete(schema.teacherBatchAssignments).where(eq(schema.teacherBatchAssignments.teacherId, id));
      }
    }

    const profileUpdate: Record<string, unknown> = {};
    if (title !== undefined) profileUpdate.title = title;
    if (timeZone !== undefined) profileUpdate.timeZone = timeZone;
    if (focusDisciplines !== undefined) profileUpdate.focusDisciplines = focusDisciplines;

    if (Object.keys(profileUpdate).length > 0) {
      await db.update(schema.teacherProfiles).set(profileUpdate).where(eq(schema.teacherProfiles.id, id));
    }

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: isActive === false ? 'deactivate' : isActive === true ? 'reactivate' : 'update',
      resourceType: 'teacher',
      resourceId: id,
      payload: { fullName, title, timeZone, focusDisciplines, isActive },
    });
    return ok({ updated: true });
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [teacher] = await db.select({ id: schema.teacherProfiles.id, title: schema.teacherProfiles.title })
      .from(schema.teacherProfiles)
      .where(eq(schema.teacherProfiles.id, id))
      .limit(1);
    if (!teacher) throw new ApiError(404, 'Teacher not found');

    const protectedCounts = await getTeacherProtectedRecordCounts([id]);
    const protectedRecordCount = protectedCounts.get(id) ?? 0;
    if (protectedRecordCount > 0) {
      throw new ApiError(
        409,
        'This teacher has historical teaching or academic records. Deactivate the account and remove batch assignments instead.',
      );
    }

    await db.delete(schema.teacherBatchAssignments).where(eq(schema.teacherBatchAssignments.teacherId, id));
    await db.delete(schema.users).where(eq(schema.users.id, id));
    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'delete',
      resourceType: 'teacher',
      resourceId: id,
      payload: { title: teacher.title },
    });
    return ok({ deleted: true });
  } catch (error) {
    return err(error);
  }
}
