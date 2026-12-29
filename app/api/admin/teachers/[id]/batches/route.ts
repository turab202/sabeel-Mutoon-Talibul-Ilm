import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { batchIds } = body ?? {};

    if (!Array.isArray(batchIds) || batchIds.some((b: unknown) => typeof b !== 'string')) {
      throw new ApiError(400, 'batchIds must be an array of batch UUIDs');
    }

    const [teacher] = await db
      .select({ id: schema.teacherProfiles.id })
      .from(schema.teacherProfiles)
      .where(eq(schema.teacherProfiles.id, id))
      .limit(1);
    if (!teacher) throw new ApiError(404, 'Teacher not found');

    // Replace-all semantics: clear the current assignments, then insert the new
    // set. The Neon HTTP driver does not support interactive transactions, so the
    // two statements run sequentially; the DELETE is idempotent and a partial
    // failure simply leaves the teacher with fewer batches, which is re-runnable.
    await db
      .delete(schema.teacherBatchAssignments)
      .where(eq(schema.teacherBatchAssignments.teacherId, id));

    if (batchIds.length > 0) {
      await db
        .insert(schema.teacherBatchAssignments)
        .values(batchIds.map((batchId: string) => ({ teacherId: id, batchId })));
    }

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'assign_batches',
      resourceType: 'teacher',
      resourceId: id,
      payload: { batchIds },
    });
    return ok({ teacherId: id, batchIds });
  } catch (error) {
    return err(error);
  }
}
