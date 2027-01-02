import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const rows = await db
      .select()
      .from(schema.studySchedules)
      .where(batchIdFilter ? eq(schema.studySchedules.batchId, batchIdFilter) : undefined)
      .orderBy(desc(schema.studySchedules.date));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const body = await request.json();
    const { batchId, courseId, weekNumber, date, dayLabel, submissionDeadline,
      dailyThathbeetPortion, newMemorizationPortion, shaykhAudioTitle,
      weeklyThathbeetCourseId, weeklyThathbeetPortion } = body ?? {};

    if (!batchId || !courseId || !weekNumber || !date || !dayLabel || !submissionDeadline ||
        !dailyThathbeetPortion || !newMemorizationPortion) {
      throw new ApiError(400, 'Missing required fields');
    }

    try {
      const [row] = await db
        .insert(schema.studySchedules)
        .values({
          batchId, courseId,
          weeklyThathbeetCourseId: weeklyThathbeetCourseId ?? null,
          weekNumber: parseInt(weekNumber),
          date, dayLabel, submissionDeadline,
          dailyThathbeetPortion, newMemorizationPortion,
          weeklyThathbeetPortion: weeklyThathbeetPortion ?? null,
          shaykhAudioTitle: shaykhAudioTitle ?? '',
        })
        .returning();
      return ok(row, 201);
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : '';
      if (msg.includes('study_schedules_batch_date_unique') || msg.includes('duplicate')) {
        throw new ApiError(409, 'Schedule entry already exists for this batch and date');
      }
      throw dbErr;
    }
  } catch (error) {
    return err(error);
  }
}
