import { eq, and, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { getAuthUser, ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: Request): Promise<Response> {
  try {
    const user = await getAuthUser(request);

    const body = (await request.json()) as { currentPassword?: unknown; newPassword?: unknown };
    const { currentPassword, newPassword } = body;

    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      throw new ApiError(400, 'New password must be at least 8 characters');
    }
    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      throw new ApiError(400, 'Current password is required');
    }

    const [row] = await db
      .select({ passwordHash: schema.users.passwordHash })
      .from(schema.users)
      .where(eq(schema.users.id, user.sub))
      .limit(1);

    if (!row) throw new ApiError(404, 'User not found');

    const valid = await verifyPassword(currentPassword, row.passwordHash);
    if (!valid) throw new ApiError(401, 'Current password is incorrect');

    const newHash = await hashPassword(newPassword);
    const now = new Date();

    await db
      .update(schema.users)
      .set({ passwordHash: newHash, updatedAt: now })
      .where(eq(schema.users.id, user.sub));

    await db
      .update(schema.refreshTokens)
      .set({ revokedAt: now })
      .where(
        and(
          eq(schema.refreshTokens.userId, user.sub),
          isNull(schema.refreshTokens.revokedAt)
        )
      );

    return ok({ message: 'Password changed' });
  } catch (error) {
    return err(error);
  }
}
