import { NextResponse } from 'next/server';
import { db, schema } from '@/lib/db';
import { err } from '@/lib/api-helpers';

/**
 * Public registration endpoint — no authentication. Rate limiting and abuse
 * protection are expected to come from the edge (Vercel) layer; this handler
 * only validates payload shape and persists the application.
 */
function makeReferenceCode(): string {
  const year = new Date().getFullYear();
  const digits = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `SN-${year}-${digits}`;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const {
      fullName, email, phone, age, gender, nationality, country, timeZone,
      preferredBatchId, recitalGroupPreference, arabicReadingLevel,
      priorMutoonExperience, motivation, weeklyCommitmentHours,
      agreedExpectations, agreedPrivacyCovenant,
    } = body ?? {};

    if (!fullName || !email || !email.includes('@') || !phone || !country || !timeZone ||
        !arabicReadingLevel || !priorMutoonExperience || !weeklyCommitmentHours) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (!agreedExpectations || !agreedPrivacyCovenant) {
      return NextResponse.json(
        { error: 'Expectations and privacy covenant must be acknowledged' },
        { status: 400 },
      );
    }

    const today = new Date().toISOString().slice(0, 10);

    // Retry loop: reference codes are unique — collisions are astronomically
    // unlikely (10k codes per year) but a retry keeps the request self-healing.
    let inserted: typeof schema.registrationApplications.$inferSelect | undefined;
    for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
      try {
        [inserted] = await db
          .insert(schema.registrationApplications)
          .values({
            referenceCode: makeReferenceCode(),
            fullName, email: String(email).toLowerCase().trim(), phone,
            age: age ?? null, gender: gender ?? null, nationality: nationality ?? null,
            country, timeZone,
            preferredBatchId: preferredBatchId ?? null,
            recitalGroupPreference: recitalGroupPreference ?? null,
            arabicReadingLevel, priorMutoonExperience,
            motivation: motivation ?? null, weeklyCommitmentHours,
            agreedExpectations: Boolean(agreedExpectations),
            agreedPrivacyCovenant: Boolean(agreedPrivacyCovenant),
            status: 'submitted', submittedAt: today,
          })
          .returning();
      } catch (dbErr: unknown) {
        const msg = dbErr instanceof Error ? dbErr.message : '';
        if (!msg.includes('reference_code') && !msg.includes('duplicate')) throw dbErr;
      }
    }

    if (!inserted) {
      return NextResponse.json({ error: 'Could not allocate a reference code' }, { status: 500 });
    }

    return NextResponse.json({ referenceCode: inserted.referenceCode }, { status: 201 });
  } catch (error) {
    return err(error);
  }
}
