import { eq, and } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');
    const batchId = user.batchId;

    const url = new URL(request.url);
    const dateParam = url.searchParams.get('date');
    const weekParam = url.searchParams.get('week');

    const today = new Date().toISOString().slice(0, 10);
    const targetDate = dateParam ?? today;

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

    const whereClause = weekParam
      ? and(
          eq(schema.assignments.batchId, batchId),
          eq(schema.assignments.weekNumber, parseInt(weekParam, 10)),
        )
      : and(
          eq(schema.assignments.batchId, batchId),
          eq(schema.assignments.assignedDate, targetDate),
        );

    const assignments = await db
      .select()
      .from(schema.assignments)
      .where(whereClause);

    const filtered = weeklyThathbeetActive
      ? assignments
      : assignments.filter((a) => a.category !== 'weekly_thathbeet');

    const withStatus = await Promise.all(
      filtered.map(async (assignment) => {
        const [sub] = await db
          .select({ status: schema.audioSubmissions.status })
          .from(schema.audioSubmissions)
          .where(
            and(
              eq(schema.audioSubmissions.studentId, user.sub),
              eq(schema.audioSubmissions.assignmentId, assignment.id),
            ),
          )
          .limit(1);
        return { ...assignment, submissionStatus: sub?.status ?? 'not_submitted' };
      }),
    );

    return ok(withStatus);
  } catch (error) {
    return err(error);
  }
}
