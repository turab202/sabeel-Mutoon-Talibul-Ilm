import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { createHash, randomBytes } from 'crypto';
import { db, schema } from '@/lib/db';
import { ok, err, ApiError } from '@/lib/api-helpers';
import { sendPasswordResetEmail } from '@/lib/email';
import { isRateLimited, getClientIp } from '@/lib/rate-limit';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 5 requests per IP per 15 minutes
    if (isRateLimited(getClientIp(request), 5, 15 * 60 * 1000)) {
      throw new ApiError(429, 'Too many requests. Please try again later.');
    }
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

      if (process.env.RESEND_API_KEY) {
        // Send real email via Resend
        await sendPasswordResetEmail(user.email, rawToken);
      } else if (process.env.NODE_ENV !== 'production') {
        // Dev fallback — log the link to console
        const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
        console.log('[dev] Password reset link:', `${appUrl}/reset-password?token=${rawToken}`);
      }
    }

    return ok({ message: genericMessage });
  } catch (error) {
    return err(error);
  }
}
