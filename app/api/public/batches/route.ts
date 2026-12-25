import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err, ApiError } from '@/lib/api-helpers';

/** Fields the public /register page actually uses. */
const PUBLIC_BATCH_COLUMNS = {
  id: schema.batches.id,
  code: schema.batches.code,
  name: schema.batches.name,
  arabicName: schema.batches.arabicName,
  level: schema.batches.level,
  status: schema.batches.status,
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
    const status = searchParams.get('status') ?? 'enrolling';

    if (status !== 'enrolling') {
      throw new ApiError(400, 'Invalid status: only "enrolling" is permitted on this endpoint');
    }

    const batches = await db
      .select(PUBLIC_BATCH_COLUMNS)
      .from(schema.batches)
      .where(eq(schema.batches.status, status));

    return ok(batches);
  } catch (error) {
    return err(error);
  }
}
