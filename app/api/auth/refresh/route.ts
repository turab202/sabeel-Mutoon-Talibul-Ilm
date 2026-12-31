import { NextRequest, NextResponse } from 'next/server';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { signAccessToken, signRefreshToken, hashRefreshToken } from '@/lib/auth';
import { ok, err, ApiError } from '@/lib/api-helpers';
import { isRateLimited, getClientIp } from '@/lib/rate-limit';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 20 refresh attempts per IP per 15 minutes
    if (isRateLimited(getClientIp(request), 20, 15 * 60 * 1000)) {
      throw new ApiError(429, 'Too many requests. Please try again later.');
    }
    const refreshToken = request.cookies.get('refresh_token')?.value;
    if (!refreshToken) throw new ApiError(401, 'No refresh token');

    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    const [tokenRow] = await db
      .select({ id: schema.refreshTokens.id, userId: schema.refreshTokens.userId })
      .from(schema.refreshTokens)
      .where(
        and(
          eq(schema.refreshTokens.tokenHash, tokenHash),
          gt(schema.refreshTokens.expiresAt, now),
          isNull(schema.refreshTokens.revokedAt)
        )
      )
      .limit(1);

    if (!tokenRow) throw new ApiError(401, 'Invalid or expired refresh token');

    const [user] = await db
      .select({ id: schema.users.id, email: schema.users.email, role: schema.users.role, isActive: schema.users.isActive })
      .from(schema.users)
      .where(eq(schema.users.id, tokenRow.userId))
      .limit(1);

    if (!user || !user.isActive) throw new ApiError(401, 'User not found or inactive');

    // Rebuild batch scope for new access token
    let batchId: string | undefined;
    let teacherBatchIds: string[] | undefined;

    if (user.role === 'student') {
      const [profile] = await db
        .select({ batchId: schema.studentProfiles.batchId })
        .from(schema.studentProfiles)
        .where(eq(schema.studentProfiles.id, user.id))
        .limit(1);
      batchId = profile?.batchId;
    } else if (user.role === 'teacher') {
      // Provisioning invariant: a teacherProfiles row must exist before a teacher's first login.
      // A teacher with no teacherProfiles row gets teacherBatchIds: [] — no error thrown
      // because the provisioning flow guarantees the profile row is created first.
      const assignments = await db
        .select({ batchId: schema.teacherBatchAssignments.batchId })
        .from(schema.teacherBatchAssignments)
        .where(eq(schema.teacherBatchAssignments.teacherId, user.id));
      teacherBatchIds = assignments.map((a) => a.batchId);
    }

    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role as 'student' | 'teacher' | 'admin',
      batchId,
      teacherBatchIds,
    });

    // Token rotation: revoke the used token and issue a new one.
    // This limits the window of a stolen refresh token to a single use.
    await db
      .update(schema.refreshTokens)
      .set({ revokedAt: now })
      .where(eq(schema.refreshTokens.id, tokenRow.id));

    const newRefreshToken = signRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await db.insert(schema.refreshTokens).values({
      userId: user.id,
      tokenHash: newTokenHash,
      expiresAt,
    });

    const isProduction = process.env.NODE_ENV === 'production';
    const response = ok({ accessToken });

    response.cookies.set('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60,
      // Intentionally scoped to /api/auth — only refresh and logout receive this cookie.
      // All other API routes use the Bearer access token in the Authorization header.
      path: '/api/auth',
    });

    return response;
  } catch (error) {
    return err(error);
  }
}
