import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

const VALID_PERMISSIONS = [
  'manage_users','manage_batches','manage_curriculum','manage_platform_settings',
  'view_all_results','conduct_recitals','conduct_oral_exams','manage_examinations',
  'publish_results','grant_permissions',
] as const;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'grant_permissions'))) throw new ApiError(403, 'Forbidden');

    const { searchParams } = new URL(request.url);
    const userIdFilter = searchParams.get('userId');

    const rows = await db
      .select({
        id: schema.adminPermissions.id,
        userId: schema.adminPermissions.userId,
        permission: schema.adminPermissions.permission,
        batchId: schema.adminPermissions.batchId,
        grantedBy: schema.adminPermissions.grantedBy,
        grantedAt: schema.adminPermissions.grantedAt,
        revokedAt: schema.adminPermissions.revokedAt,
        fullName: schema.users.fullName,
        email: schema.users.email,
      })
      .from(schema.adminPermissions)
      .innerJoin(schema.users, eq(schema.adminPermissions.userId, schema.users.id))
      .where(
        and(
          userIdFilter ? eq(schema.adminPermissions.userId, userIdFilter) : undefined,
        ),
      );

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'grant_permissions'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { userId, permission, batchId } = body ?? {};

    if (!userId || !permission) throw new ApiError(400, 'userId and permission are required');
    if (!VALID_PERMISSIONS.includes(permission as typeof VALID_PERMISSIONS[number])) {
      throw new ApiError(400, 'Invalid permission value');
    }

    const [targetUser] = await db
      .select({ id: schema.users.id, role: schema.users.role })
      .from(schema.users)
      .where(and(eq(schema.users.id, userId), eq(schema.users.role, 'admin')))
      .limit(1);
    if (!targetUser) throw new ApiError(404, 'Admin user not found');

    // Check for existing active grant
    const existing = await hasPermission(userId, permission, batchId);
    if (existing) throw new ApiError(409, 'Permission already granted');

    const [row] = await db
      .insert(schema.adminPermissions)
      .values({ userId, permission, batchId: batchId ?? null, grantedBy: user.sub })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
