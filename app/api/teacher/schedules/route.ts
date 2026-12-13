import { desc, inArray } from 'drizzle-orm';import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.studySchedules)
      .where(inArray(schema.studySchedules.batchId, ids))
      .orderBy(desc(schema.studySchedules.date));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const body = await request.json();
    const { batchId, courseId, weekNumber, date, dayLabel, submissionDeadline,
      dailyThathbeetPortion, newMemorizationPortion, shaykhAudioTitle,
      weeklyThathbeetPortion, weeklyThathbeetCourseId } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!courseId || !weekNumber || !date || !dayLabel || !submissionDeadline ||
        !dailyThathbeetPortion || !newMemorizationPortion || !shaykhAudioTitle) {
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
          shaykhAudioTitle,
        })
        .returning();
      return ok(row, 201);
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : '';
      if (msg.includes('unique') || msg.includes('duplicate')) {
        throw new ApiError(409, 'Schedule entry already exists for this batch and date');
      }
      throw dbErr;
    }
  } catch (error) {
    return err(error);
  }
}
