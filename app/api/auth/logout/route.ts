import { NextRequest, NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, ok, err } from '@/lib/api-helpers';
import { hashRefreshToken } from '@/lib/auth';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Auth is best-effort on logout — don't block if token is already expired
    try {
      await getAuthUser(request);
    } catch {
      // Continue to clear the cookie even if the access token is expired
    }

    const refreshToken = request.cookies.get('refresh_token')?.value;
    if (refreshToken) {
      const tokenHash = hashRefreshToken(refreshToken);
      await db
        .update(schema.refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(schema.refreshTokens.tokenHash, tokenHash)
          )
        );
    }

    const response = ok({ message: 'Logged out successfully' });
    response.cookies.set('refresh_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0,
      path: '/api/auth',
    });
    return response;
  } catch (error) {
    return err(error);
  }
}
