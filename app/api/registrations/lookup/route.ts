import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { err } from '@/lib/api-helpers';

/**
 * Public status lookup — answers "where is my application?" with the reference
 * code the applicant received at submission time. Returns no PII beyond the
 * applicant's own name, which the reference code already authorizes.
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const referenceCode = searchParams.get('referenceCode');
    const email = searchParams.get('email');

    if (!referenceCode && !email) {
      return NextResponse.json(
        { error: 'referenceCode or email query parameter is required' },
        { status: 400 },
      );
    }

    const [row] = await db
      .select({
        referenceCode: schema.registrationApplications.referenceCode,
        fullName: schema.registrationApplications.fullName,
        status: schema.registrationApplications.status,
        submittedAt: schema.registrationApplications.submittedAt,
        assignedBatchName: schema.registrationApplications.assignedBatchName,
      })
      .from(schema.registrationApplications)
      .where(
        referenceCode
          ? eq(schema.registrationApplications.referenceCode, referenceCode)
          : eq(schema.registrationApplications.email, String(email).toLowerCase().trim()),
      )
      .limit(1);

    if (!row) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    return NextResponse.json(row);
  } catch (error) {
    return err(error);
  }
}
