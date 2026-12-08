import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { schema } from '@/lib/db';
import { signAccessToken, signRefreshToken, hashRefreshToken, verifyPassword } from '@/lib/auth';
import { ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { email, password } = body ?? {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      throw new ApiError(400, 'Valid email is required');
    }
    if (!password || typeof password !== 'string') {
      throw new ApiError(400, 'Password is required');
    }

    // Find user
    const [user] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        passwordHash: schema.users.passwordHash,
        role: schema.users.role,
        fullName: schema.users.fullName,
        isActive: schema.users.isActive,
      })
      .from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase().trim()))
      .limit(1);

    // Generic error — never reveal whether email or password was wrong
    const genericError = new ApiError(401, 'Invalid email or password');

    if (!user || !user.isActive) throw genericError;
    const passwordOk = await verifyPassword(password, user.passwordHash);
    if (!passwordOk) throw genericError;

    // Build token payload based on role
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

    const refreshToken = signRefreshToken();
    const tokenHash = hashRefreshToken(refreshToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // Store hashed refresh token
    await db.insert(schema.refreshTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    // Update last login
    await db
      .update(schema.users)
      .set({ lastLoginAt: new Date() })
      .where(eq(schema.users.id, user.id));

    const isProduction = process.env.NODE_ENV === 'production';
    const response = ok({
      accessToken,
      user: { id: user.id, email: user.email, role: user.role, fullName: user.fullName },
    });

    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60,
      path: '/api/auth',
    });

    return response;
  } catch (error) {
    return err(error);
  }
}
