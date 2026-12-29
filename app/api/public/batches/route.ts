import { eq, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';

/** Fields the public /register page actually uses. */
const PUBLIC_BATCH_COLUMNS = {
  id: schema.batches.id,
  code: schema.batches.code,
  name: schema.batches.name,
  arabicName: schema.batches.arabicName,
  level: schema.batches.level,
  status: schema.batches.status,
  timeZone: schema.batches.timeZone,
  audienceRestriction: schema.batches.audienceRestriction,
  registrationDeadline: schema.batches.registrationDeadline,
  supervisors: schema.batches.supervisors,
  summary: schema.batches.summary,
  curriculumTexts: schema.batches.curriculumTexts,
  recitalSlotOptions: schema.batches.recitalSlotOptions,
  bannerImageUrl: schema.batches.bannerImageUrl,
  startDate: schema.batches.startDate,
} as const;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') ?? 'all';

    if (status === 'enrolling' || status === 'active') {
      // 'enrolling' visibility also surfaces batches whose independent
      // registration flag is open, so admins control the public window
      // without changing the batch lifecycle status.
      const batches = await db
        .select(PUBLIC_BATCH_COLUMNS)
        .from(schema.batches)
        .where(
          status === 'enrolling'
            ? or(eq(schema.batches.status, 'enrolling'), eq(schema.batches.registrationOpen, true))
            : eq(schema.batches.status, status),
        );
      return ok(batches);
    }

    // 'all' or no param — return everything
    const batches = await db
      .select(PUBLIC_BATCH_COLUMNS)
      .from(schema.batches);
    return ok(batches);
  } catch (error) {
    return err(error);
  }
}
