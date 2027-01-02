import { eq, and, inArray, desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';
import { materialPublicUrl } from '@/lib/material-urls';
import { localDateString, normalizeTimeZone } from '@/lib/assignment-week';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');
    const batchId = user.batchId;

    const url = new URL(request.url);
    const dateParam = url.searchParams.get('date');
    const weekParam = url.searchParams.get('week');
    const latestWeekParam = url.searchParams.get('latestWeek') === 'true';

    const [batch] = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.id, batchId))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    // "Today" is the batch's local calendar date, not the server's UTC date —
    // batches store display strings like `Asia/Karachi (PKT UTC+5)` that must
    // be sanitized before Intl can use them.
    const today = localDateString(normalizeTimeZone(batch.timeZone));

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

    // Explicit date slice (an omitted `date` falls back to the batch's local
    // today); `latestWeek=true` and the no-param request both resolve the
    // batch's active week instead of slicing by date.
    const targetDate = dateParam ?? today;

    let whereClause;
    if (weekParam) {
      // Explicit week filter — unchanged semantics.
      whereClause = and(
        eq(schema.assignments.batchId, batchId),
        eq(schema.assignments.weekNumber, parseInt(weekParam, 10)),
      );
    } else if (dateParam && !latestWeekParam) {
      whereClause = and(
        eq(schema.assignments.batchId, batchId),
        eq(schema.assignments.assignedDate, targetDate),
      );
    } else {
      // No params (or latestWeek=true): resolve the batch's active week from the
      // latest published weekly portion pack, falling back to the latest
      // assignment week, and return that whole week's rows. Filtering by the
      // UTC server date misses assignments published on any other day.
      const [latestPack] = await db
        .select({ weekNumber: schema.weeklyPortionPacks.weekNumber })
        .from(schema.weeklyPortionPacks)
        .where(eq(schema.weeklyPortionPacks.batchId, batchId))
        .orderBy(desc(schema.weeklyPortionPacks.weekNumber))
        .limit(1);
      let resolvedWeek = latestPack?.weekNumber ?? null;
      if (resolvedWeek === null) {
        const [latestAssignment] = await db
          .select({ weekNumber: schema.assignments.weekNumber })
          .from(schema.assignments)
          .where(eq(schema.assignments.batchId, batchId))
          .orderBy(desc(schema.assignments.weekNumber))
          .limit(1);
        resolvedWeek = latestAssignment?.weekNumber ?? null;
      }
      if (resolvedWeek === null) return ok([]);
      whereClause = and(
        eq(schema.assignments.batchId, batchId),
        eq(schema.assignments.weekNumber, resolvedWeek),
      );
    }

    const assignments = await db
      .select()
      .from(schema.assignments)
      .where(whereClause);

    const filtered = weeklyThathbeetActive
      ? assignments
      : assignments.filter((a) => a.category !== 'weekly_thathbeet');

    // Single query for all submission statuses — avoids N+1 round trips.
    const assignmentIds = filtered.map((a) => a.id);
    const submissions =
      assignmentIds.length > 0
        ? await db
            .select({
              assignmentId: schema.audioSubmissions.assignmentId,
              status: schema.audioSubmissions.status,
            })
            .from(schema.audioSubmissions)
            .where(
              and(
                eq(schema.audioSubmissions.studentId, user.sub),
                inArray(schema.audioSubmissions.assignmentId, assignmentIds),
              ),
            )
        : [];

    // Fetch photo + heading from weekly portion packs for assignments that have one
    const portionIds = filtered
      .map((a) => a.weeklyPortionId)
      .filter((id): id is string => id !== null);
    const portions =
      portionIds.length > 0
        ? await db
            .select({
              id: schema.weeklyPortionPacks.id,
              photoStorageKey: schema.weeklyPortionPacks.photoStorageKey,
              englishBookHeading: schema.weeklyPortionPacks.englishBookHeading,
            })
            .from(schema.weeklyPortionPacks)
            .where(inArray(schema.weeklyPortionPacks.id, portionIds))
        : [];
    const portionMap = new Map(portions.map((p) => [p.id, p]));

    const statusMap = new Map(submissions.map((s) => [s.assignmentId, s.status]));
    const withStatus = filtered.map((a) => {
      const portion = a.weeklyPortionId ? portionMap.get(a.weeklyPortionId) : undefined;
      return {
        ...a,
        submissionStatus: statusMap.get(a.id) ?? 'not_submitted',
        slidePhotoUrl: materialPublicUrl(portion?.photoStorageKey) ?? null,
        englishBookHeading: portion?.englishBookHeading ?? null,
      };
    });

    return ok(withStatus);
  } catch (error) {
    return err(error);
  }
}
