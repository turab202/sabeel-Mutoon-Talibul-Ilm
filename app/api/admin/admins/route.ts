import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

/**
 * GET /api/admin/admins
 * Returns all users with role='admin'.
 * Requires grant_permissions permission.
 */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'grant_permissions'))) {
      throw new ApiError(403, 'Requires grant_permissions');
    }

    const rows = await db
      .select({
        id: schema.users.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .where(eq(schema.users.role, 'admin'));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

/**
 * POST /api/admin/admins
 * Creates a new admin user account with a generated temp password.
 * Requires grant_permissions permission.
 */
export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'grant_permissions'))) {
      throw new ApiError(403, 'Requires grant_permissions');
    }

    const body = await request.json();
    const { email, fullName } = body ?? {};
    if (!email || !fullName) throw new ApiError(400, 'email and fullName are required');

    const { hashPassword, generateTempPassword } = await import('@/lib/auth');
    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);

    const [newUser] = await db
      .insert(schema.users)
      .values({ email: email.trim().toLowerCase(), passwordHash, role: 'admin', fullName: fullName.trim() })
      .returning();

    return ok(
      { user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName }, tempPassword },
      201
    );
  } catch (error) {
    return err(error);
  }
}
