import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const [batch] = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.id, user.batchId))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    const [settings] = await db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.id, 1))
      .limit(1);
    if (!settings) throw new ApiError(500, 'Platform settings not found');

    const weeklyThathbeetEnabled = isWeeklyThathbeetActive(
      batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
      settings.weeklyThathbeetDefaultEnabled,
    );

    return ok({
      id: batch.id,
      code: batch.code,
      name: batch.name,
      arabicName: batch.arabicName,
      status: batch.status,
      timeZone: batch.timeZone,
      currentMutoonId: batch.currentMutoonId,
      weeklyThathbeetEnabled,
      weeklyThathbeetNote: batch.weeklyThathbeetNote,
      studyDays: batch.studyDays,
      summary: batch.summary,
      leadTeacherId: batch.leadTeacherId,
    });
  } catch (error) {
    return err(error);
  }
}
