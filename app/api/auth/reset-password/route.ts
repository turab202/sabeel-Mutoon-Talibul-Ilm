import { NextRequest, NextResponse } from 'next/server';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { createHash } from 'crypto';
import { db, schema } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { token, password } = body ?? {};

    if (!token || typeof token !== 'string') {
      throw new ApiError(400, 'Invalid or expired reset token.');
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters.');
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const now = new Date();

    const [user] = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(
        and(
          eq(schema.users.passwordResetToken, tokenHash),
          gt(schema.users.passwordResetExpiresAt, now)
        )
      )
      .limit(1);

    if (!user) {
      throw new ApiError(400, 'Invalid or expired reset token.');
    }

    const newHash = await hashPassword(password);

    await db
      .update(schema.users)
      .set({
        passwordHash: newHash,
        passwordResetToken: null,
        passwordResetExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, user.id));

    // Revoke all existing refresh tokens for this user
    await db
      .update(schema.refreshTokens)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(schema.refreshTokens.userId, user.id),
          isNull(schema.refreshTokens.revokedAt)
        )
      );

    return ok({ message: 'Password updated successfully.' });
  } catch (error) {
    return err(error);
  }
}
