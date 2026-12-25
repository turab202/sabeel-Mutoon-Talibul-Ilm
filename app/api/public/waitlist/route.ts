import { db, schema } from '@/lib/db';
import { ok, err, ApiError } from '@/lib/api-helpers';

/**
 * POST /api/public/waitlist
 * No authentication required — public-facing waitlist sign-up.
 * Persists a waitlist_interest_records row.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, email, country, timeZone, preferredLevel, notes } = body ?? {};

    if (
      typeof fullName !== 'string' || fullName.trim().length < 2 ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof country !== 'string' || country.trim().length < 2 ||
      typeof preferredLevel !== 'string' || preferredLevel.trim().length < 1
    ) {
      throw new ApiError(400, 'fullName, email, country, and preferredLevel are required');
    }

    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    const [row] = await db
      .insert(schema.waitlistInterestRecords)
      .values({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        country: country.trim(),
        timeZone: typeof timeZone === 'string' ? timeZone.trim() : 'UTC',
        preferredLevel: preferredLevel.trim(),
        notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
        submittedAt: today,
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
