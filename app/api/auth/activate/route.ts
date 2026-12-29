import { createHash } from 'crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { ok, err, ApiError } from '@/lib/api-helpers';

/**
 * POST /api/auth/activate
 *
 * Consumes a one-time activation token and sets the user's password.
 * The token is the raw 64-hex string from the activation link
 * (/activate?token=<rawToken>). It is sha256-hashed here before lookup
 * — only the hash is stored in the DB.
 *
 * body: { token: string, password: string }
 * Returns: { success: true, email: string }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = body ?? {};

    if (!token || typeof token !== 'string') {
      throw new ApiError(400, 'Activation token is required');
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters');
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const now = new Date();

    const [tokenRow] = await db
      .select()
      .from(schema.accountActivationTokens)
      .where(
        and(
          eq(schema.accountActivationTokens.tokenHash, tokenHash),
          isNull(schema.accountActivationTokens.consumedAt),
          gt(schema.accountActivationTokens.expiresAt, now),
        ),
      )
      .limit(1);

    if (!tokenRow) {
      throw new ApiError(400, 'Activation link is invalid or has already been used');
    }

    const newPasswordHash = await hashPassword(password);

    // Atomically activate user + mark token consumed
    const [user] = await db.transaction(async (tx) => {
      const updatedUsers = await tx
        .update(schema.users)
        .set({ isActive: true, passwordHash: newPasswordHash, updatedAt: new Date() })
        .where(eq(schema.users.id, tokenRow.userId))
        .returning({ id: schema.users.id, email: schema.users.email });

      await tx
        .update(schema.accountActivationTokens)
        .set({ consumedAt: now })
        .where(eq(schema.accountActivationTokens.id, tokenRow.id));

      return updatedUsers;
    });

    if (!user) throw new ApiError(500, 'Failed to activate account');

    return ok({ success: true, email: user.email });
  } catch (error) {
    return err(error);
  }
}
