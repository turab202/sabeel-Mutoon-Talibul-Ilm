import { eq, asc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');
    const batchId = user.batchId;

    const [batch] = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.id, batchId))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    const [settings] = await db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.id, 1))
      .limit(1);
    if (!settings) throw new ApiError(500, 'Platform settings not found');

    const weeklyThathbeetActive = isWeeklyThathbeetActive(
      batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
      settings.weeklyThathbeetDefaultEnabled,
    );

    const rows = await db
      .select()
      .from(schema.studySchedules)
      .where(eq(schema.studySchedules.batchId, batchId))
      .orderBy(asc(schema.studySchedules.date));

    const result = weeklyThathbeetActive
      ? rows
      : rows.map((row) => ({ ...row, weeklyThathbeetPortion: null }));

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
