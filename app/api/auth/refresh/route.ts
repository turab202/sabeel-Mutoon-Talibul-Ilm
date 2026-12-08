import { NextRequest, NextResponse } from 'next/server';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { signAccessToken, hashRefreshToken } from '@/lib/auth';
import { ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const refreshToken = request.cookies.get('refresh_token')?.value;
    if (!refreshToken) throw new ApiError(401, 'No refresh token');

    const tokenHash = hashRefreshToken(refreshToken);
    const now = new Date();

    const [tokenRow] = await db
      .select({ userId: schema.refreshTokens.userId })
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
      .select({ id: schema.users.id, role: schema.users.role, isActive: schema.users.isActive })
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
      // teacherBatchAssignments.teacherId is a FK to teacherProfiles.id (same UUID as users.id).
      // A teacher with no teacherProfiles row will get teacherBatchIds: [] — no error is thrown
      // because the provisioning flow guarantees the profile row is created first.
      const assignments = await db
        .select({ batchId: schema.teacherBatchAssignments.batchId })
        .from(schema.teacherBatchAssignments)
        .where(eq(schema.teacherBatchAssignments.teacherId, user.id));
      teacherBatchIds = assignments.map((a) => a.batchId);
    }

    const accessToken = await signAccessToken({
      sub: user.id,
      role: user.role as 'student' | 'teacher' | 'admin',
      batchId,
      teacherBatchIds,
    });

    return ok({ accessToken });
  } catch (error) {
    return err(error);
  }
}
