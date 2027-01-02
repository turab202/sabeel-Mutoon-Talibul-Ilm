import { and, asc, desc, eq } from 'drizzle-orm';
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
    const { batchId, courseId: requestedCourseId, weekNumber, date, dayLabel, submissionDeadline,
      dailyThathbeetPortion, newMemorizationPortion, shaykhAudioTitle,
      weeklyThathbeetCourseId, weeklyThathbeetPortion } = body ?? {};

    if (!batchId || !weekNumber || !date || !dayLabel || !submissionDeadline ||
        !dailyThathbeetPortion || !newMemorizationPortion) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [batch] = await db
      .select({
        id: schema.batches.id,
        currentMutoonId: schema.batches.currentMutoonId,
      })
      .from(schema.batches)
      .where(eq(schema.batches.id, batchId))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    const [course] = requestedCourseId
      ? await db
          .select({ id: schema.courses.id })
          .from(schema.courses)
          .where(and(
            eq(schema.courses.id, requestedCourseId),
            eq(schema.courses.batchId, batchId),
            eq(schema.courses.isAssigned, true),
          ))
          .limit(1)
      : batch.currentMutoonId
        ? await db
            .select({ id: schema.courses.id })
            .from(schema.courses)
            .where(and(
              eq(schema.courses.batchId, batchId),
              eq(schema.courses.mutoonId, batch.currentMutoonId),
              eq(schema.courses.isAssigned, true),
            ))
            .limit(1)
        : await db
            .select({ id: schema.courses.id })
            .from(schema.courses)
            .where(and(
              eq(schema.courses.batchId, batchId),
              eq(schema.courses.isAssigned, true),
            ))
            .orderBy(asc(schema.courses.orderIndex))
            .limit(1);
    if (!course) {
      throw new ApiError(400, 'Assign a course to this batch before creating a schedule entry');
    }

    try {
      const [row] = await db
        .insert(schema.studySchedules)
        .values({
          batchId, courseId: course.id,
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
