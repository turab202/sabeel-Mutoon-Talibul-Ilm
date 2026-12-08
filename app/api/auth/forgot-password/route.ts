import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { createHash, randomBytes } from 'crypto';
import { db, schema } from '@/lib/db';
import { ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { email } = body ?? {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      throw new ApiError(400, 'Valid email is required');
    }

    const genericMessage = 'If that email is registered, a reset link has been sent.';

    const [user] = await db
      .select({ id: schema.users.id, email: schema.users.email })
      .from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase().trim()))
      .limit(1);

    if (user) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await db
        .update(schema.users)
        .set({
          passwordResetToken: tokenHash,
          passwordResetExpiresAt: expiresAt,
        })
        .where(eq(schema.users.id, user.id));

      // Log reset URL in non-production only — never write tokens to production logs
      if (process.env.NODE_ENV !== 'production') {
        const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
        console.log('[dev] Password reset link:', `${appUrl}/reset-password?token=${rawToken}`);
      }
    }

    return ok({ message: genericMessage });
  } catch (error) {
    return err(error);
  }
}
