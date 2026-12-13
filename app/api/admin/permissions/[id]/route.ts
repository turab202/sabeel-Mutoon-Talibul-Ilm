import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'grant_permissions'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;

    const [grant] = await db
      .select()
      .from(schema.adminPermissions)
      .where(eq(schema.adminPermissions.id, id))
      .limit(1);

    if (!grant) throw new ApiError(404, 'Permission grant not found');
    if (grant.revokedAt != null) throw new ApiError(409, 'Permission already revoked');

    const [updated] = await db
      .update(schema.adminPermissions)
      .set({ revokedAt: new Date() })
      .where(eq(schema.adminPermissions.id, id))
      .returning();

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
