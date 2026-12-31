import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { err } from '@/lib/api-helpers';
import { mergeRegistrationConfiguration } from '@/lib/registration-config';

/**
 * Public registration endpoint — no authentication. Rate limiting and abuse
 * protection are expected to come from the edge (Vercel) layer; this handler
 * only validates payload shape and persists the application.
 *
 * Optional `formSlug`: when supplied, the application is validated against the
 * published registration form it names. Existing-student onboarding forms use a
 * reduced required field set (fullName, email, phone, preferredBatchId) and the
 * batch must be one of the form's eligible batches. Without `formSlug` the
 * original full-application validation applies unchanged.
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
      agreedExpectations, agreedPrivacyCovenant, formSlug,
    } = body ?? {};

    let formId: string | null = null;
    let applicationType: string | null = null;
    let eligibleBatchIds: string[] = [];
    let registrationConfiguration = mergeRegistrationConfiguration(undefined);

    if (formSlug) {
      const [form] = await db
        .select()
        .from(schema.registrationForms)
        .where(eq(schema.registrationForms.slug, String(formSlug)))
        .limit(1);
      if (!form) {
        return NextResponse.json({ error: 'Unknown registration form' }, { status: 400 });
      }
      if (form.status !== 'published') {
        return NextResponse.json(
          { error: 'This registration form is not currently available' },
          { status: 410 },
        );
      }
      const now = Date.now();
      if (form.opensAt && now < form.opensAt.getTime()) {
        return NextResponse.json(
          { error: 'Registration for this form has not opened yet' },
          { status: 410 },
        );
      }
      if (form.closesAt && now > form.closesAt.getTime()) {
        return NextResponse.json(
          { error: 'Registration for this form is closed' },
          { status: 410 },
        );
      }

      const links = await db
        .select({ batchId: schema.registrationFormBatches.batchId })
        .from(schema.registrationFormBatches)
        .where(eq(schema.registrationFormBatches.formId, form.id));
      eligibleBatchIds = links.map((link) => link.batchId);
      formId = form.id;
      applicationType = form.formType;
      registrationConfiguration = mergeRegistrationConfiguration(form.configuration);
    }

    const isOnboarding = applicationType === 'existing_student_onboarding';

    if (!isOnboarding && !preferredBatchId) {
      return NextResponse.json({ error: 'Please select an available batch' }, { status: 400 });
    }
    if (!isOnboarding && formId && !eligibleBatchIds.includes(preferredBatchId)) {
      return NextResponse.json(
        { error: 'The selected batch is not available on this registration form' },
        { status: 400 },
      );
    }
    if (!isOnboarding && preferredBatchId) {
      const [batch] = await db
        .select({
          status: schema.batches.status,
          registrationOpen: schema.batches.registrationOpen,
        })
        .from(schema.batches)
        .where(eq(schema.batches.id, preferredBatchId))
        .limit(1);
      if (!batch || (batch.status !== 'enrolling' && !batch.registrationOpen)) {
        return NextResponse.json(
          { error: 'Registration is not open for the selected batch' },
          { status: 400 },
        );
      }
    }

    if (isOnboarding) {
      if (!fullName || !email || !email.includes('@') || !phone || !preferredBatchId) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      if (!eligibleBatchIds.includes(preferredBatchId)) {
        return NextResponse.json(
          { error: 'The selected batch is not available on this registration form' },
          { status: 400 },
        );
      }
    } else {
      const requiredFields = registrationConfiguration.fields;
      const numericAge = age === undefined || age === null || age === '' ? null : Number(age);
      if (
        !fullName
        || !email
        || !email.includes('@')
        || !phone
        || phone.trim().length < 6
        || (requiredFields.fullName.required && !fullName)
        || (requiredFields.email.required && (!email || !email.includes('@')))
        || (requiredFields.phone.required && !phone)
        || (requiredFields.country.required && !country)
        || (requiredFields.timeZone.required && !timeZone)
        || (requiredFields.arabicReadingLevel.required && !arabicReadingLevel)
        || (requiredFields.priorMutoonExperience.required && !priorMutoonExperience)
        || (requiredFields.weeklyCommitment.required && !weeklyCommitmentHours)
        || (requiredFields.age.required && !age)
        || (numericAge !== null &&
          (!Number.isFinite(numericAge) ||
            numericAge < registrationConfiguration.minimumAge ||
            numericAge > registrationConfiguration.maximumAge))
        || (requiredFields.nationality.required && !nationality)
        || (requiredFields.gender.required && !gender)
        || (requiredFields.recitalGroup.required && !recitalGroupPreference)
        || (requiredFields.motivation.required && !motivation)
      ) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
      }
      if (!agreedExpectations || !agreedPrivacyCovenant) {
        return NextResponse.json(
          { error: 'Expectations and privacy covenant must be acknowledged' },
          { status: 400 },
        );
      }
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
            country: country ?? 'Not provided',
            timeZone: timeZone ?? 'Asia/Karachi (PKT UTC+5)',
            preferredBatchId: preferredBatchId ?? null,
            recitalGroupPreference: recitalGroupPreference ?? null,
            arabicReadingLevel: arabicReadingLevel ?? 'intermediate',
            priorMutoonExperience: priorMutoonExperience ?? 'None listed',
            motivation: motivation ?? null,
            weeklyCommitmentHours: weeklyCommitmentHours ?? '5–7 hours / week',
            agreedExpectations: Boolean(agreedExpectations ?? isOnboarding),
            agreedPrivacyCovenant: Boolean(agreedPrivacyCovenant ?? isOnboarding),
            status: 'submitted', submittedAt: today,
            ...(formId && { formId }),
            ...(applicationType && { applicationType }),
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
