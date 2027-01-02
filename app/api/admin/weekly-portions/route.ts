import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { isWeeklyThathbeetActive } from '@/lib/scoring';
import {
  buildPackAssignmentRows,
  packWeeklyDueDate,
  selectWeekScheduleRows,
} from '@/lib/weekly-portion-assignments';
import { publishedWeekWindow } from '@/lib/assignment-week';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;
type Category = (typeof VALID_CATEGORIES)[number];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const packs = await db
      .select()
      .from(schema.weeklyPortionPacks)
      .where(batchIdFilter ? eq(schema.weeklyPortionPacks.batchId, batchIdFilter) : undefined)
      .orderBy(desc(schema.weeklyPortionPacks.weekNumber));

    // Embed the linked assignment row on each pack for edit prefill.
    const packIds = packs.map((p) => p.id);
    const assignmentsByPackId: Record<string, typeof schema.assignments.$inferSelect> = {};
    if (packIds.length > 0) {
      const allAssignments = await db
        .select()
        .from(schema.assignments)
        .where(inArray(schema.assignments.weeklyPortionId, packIds));
      for (const a of allAssignments) {
        if (a.weeklyPortionId) assignmentsByPackId[a.weeklyPortionId] = a;
      }
    }

    const rows = packs.map((p) => ({
      ...p,
      assignment: assignmentsByPackId[p.id] ?? null,
    }));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const {
      batchId, courseId, mutoonId, weekNumber, title, portionLabel, publishedAt,
      teacherName, arabicTextSlide, audioTitle, audioDurationSeconds, explanationNotes,
      englishBookHeading, photoStorageKey, audioStorageKey, explanationAudioTitle,
      explanationAudioStorageKey, explanationAudioDurationSeconds, bookPageReference,
      explanationAudioUrl, bookPdfStorageKey, category, dueDate,
    } = body ?? {};

    // Optional-with-default fields mirror the teacher route contract:
    // arabicTextSlide / audioTitle / explanationNotes / audioDurationSeconds may be
    // omitted by the admin modal and are defaulted here instead of rejecting the pack.
    if (!batchId || !weekNumber || !title || !portionLabel || !publishedAt || !teacherName) {
      throw new ApiError(400, 'Missing required fields');
    }

    if (category && !VALID_CATEGORIES.includes(category as Category)) {
      throw new ApiError(400, 'Invalid category');
    }
    const resolvedCategory: Category = VALID_CATEGORIES.includes(category as Category)
      ? (category as Category)
      : 'new_memorization';

    const [batch] = await db
      .select({
        id: schema.batches.id,
        currentMutoonId: schema.batches.currentMutoonId,
        weeklyThathbeetOverride: schema.batches.weeklyThathbeetOverride,
        timeZone: schema.batches.timeZone,
      })
      .from(schema.batches)
      .where(eq(schema.batches.id, batchId))
      .limit(1);
    if (!batch) throw new ApiError(400, 'Batch not found');

    // Weekly-thathbeet gate is resolved for every publish: the weekly row is
    // only created when the batch allows it, while an explicit weekly-thathbeet
    // publish request is still rejected outright when disabled.
    const [settings] = await db.select().from(schema.platformSettings).where(eq(schema.platformSettings.id, 1)).limit(1);
    if (!settings) throw new ApiError(500, 'Configuration not found');
    const weeklyActive = isWeeklyThathbeetActive(
      batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
      settings.weeklyThathbeetDefaultEnabled,
    );
    if (resolvedCategory === 'weekly_thathbeet' && !weeklyActive) {
      throw new ApiError(403, 'Weekly thathbeet is not active for this batch');
    }

    const parsedWeek = parseInt(weekNumber);

    // Duplicate-week guard — the pack list treats (batchId, weekNumber) as unique.
    const [duplicate] = await db
      .select({ id: schema.weeklyPortionPacks.id })
      .from(schema.weeklyPortionPacks)
      .where(
        and(
          eq(schema.weeklyPortionPacks.batchId, batchId),
          eq(schema.weeklyPortionPacks.weekNumber, parsedWeek),
        ),
      )
      .limit(1);
    if (duplicate) {
      throw new ApiError(409, 'A weekly portion already exists for this batch and week');
    }

    // Resolve mutoonId/courseId server-side when the modal omits them (mirrors the
    // teacher route). The courses table has a unique constraint on (batchId, mutoonId).
    let resolvedMutoonId: string | undefined = mutoonId;
    if (!resolvedMutoonId && courseId && courseId !== batchId) {
      const [course] = await db
        .select({ mutoonId: schema.courses.mutoonId })
        .from(schema.courses)
        .where(eq(schema.courses.id, courseId))
        .limit(1);
      resolvedMutoonId = course?.mutoonId;
    }
    if (!resolvedMutoonId) resolvedMutoonId = batch.currentMutoonId ?? undefined;
    if (!resolvedMutoonId) {
      throw new ApiError(400, 'Mutoon could not be resolved — select a Mutoon or set the batch current Mutoon first');
    }

    let resolvedCourseId: string | undefined =
      courseId && courseId !== batchId ? courseId : undefined;
    if (!resolvedCourseId) {
      const [course] = await db
        .select({ id: schema.courses.id })
        .from(schema.courses)
        .where(
          and(
            eq(schema.courses.batchId, batchId),
            eq(schema.courses.mutoonId, resolvedMutoonId),
          ),
        )
        .limit(1);
      if (!course) {
        throw new ApiError(400, 'No course found for this batch and mutoon — create the course first');
      }
      resolvedCourseId = course.id;
    }

    const slideText =
      typeof arabicTextSlide === 'string' && arabicTextSlide.trim()
        ? arabicTextSlide.trim()
        : portionLabel;
    const resolvedAudioTitle =
      typeof audioTitle === 'string' && audioTitle.trim() ? audioTitle.trim() : portionLabel;
    const resolvedNotes =
      typeof explanationNotes === 'string' && explanationNotes.trim()
        ? explanationNotes.trim()
        : '';
    const durationValue = Number(audioDurationSeconds);
    const resolvedDuration = Number.isFinite(durationValue) && durationValue > 0
      ? Math.round(durationValue)
      : 0;
    const publishedDate = String(publishedAt).slice(0, 10);

    const result = await db.transaction(async (tx) => {
      const [pack] = await tx
        .insert(schema.weeklyPortionPacks)
        .values({
          batchId, courseId: resolvedCourseId, mutoonId: resolvedMutoonId,
          weekNumber: parsedWeek,
          title, portionLabel, publishedAt: publishedDate, teacherName,
          arabicTextSlide: slideText,
          englishBookHeading: englishBookHeading ?? null,
          audioTitle: resolvedAudioTitle, audioStorageKey: audioStorageKey ?? null,
          audioDurationSeconds: resolvedDuration,
          explanationAudioTitle: explanationAudioTitle ?? null,
          explanationAudioStorageKey: explanationAudioStorageKey ?? null,
          explanationAudioUrl: explanationAudioUrl ?? null,
          explanationAudioDurationSeconds: explanationAudioDurationSeconds ?? null,
          explanationNotes: resolvedNotes,
          bookPageReference: bookPageReference ?? null,
          bookPdfStorageKey: bookPdfStorageKey ?? null,
          photoStorageKey: photoStorageKey ?? null,
        })
        .returning();

      // Expand the pack into the full week's assignment set (one daily row per
      // study day Sun–Sat plus a weekly row when active). Schedule rows — when
      // they exist for this batch/week — supply the thathbeet portion labels
      // and the daily submission deadline.
      const weekWindow = publishedWeekWindow(publishedDate);
      const scheduleRows = await selectWeekScheduleRows(tx, batchId, parsedWeek, weekWindow);
      const weeklyScheduleDeadline = scheduleRows.find(
        (row) => (row.weeklyThathbeetPortion ?? '').trim().length > 0,
      )?.submissionDeadline ?? null;
      const weeklyDue = packWeeklyDueDate(publishedDate, weeklyScheduleDeadline, batch.timeZone);

      const [assignment] = await tx
        .insert(schema.assignments)
        .values({
          batchId, courseId: resolvedCourseId, mutoonId: resolvedMutoonId,
          category: resolvedCategory, source: 'weekly_portion',
          cadence: 'weekly_once', title, portionLabel,
          arabicExcerpt: slideText.slice(0, 500),
          assignedDate: publishedDate,
          dueDate: dueDate ? new Date(dueDate) : weeklyDue,
          weekNumber: parsedWeek,
          weeklyPortionId: pack.id,
          createdBy: user.sub,
        })
        .returning();

      const { dailyRows, weeklyRow } = buildPackAssignmentRows({
        pack,
        scheduleRows,
        weeklyThathbeetActive: weeklyActive,
        chosenCategory: resolvedCategory,
        batchTimeZone: batch.timeZone,
      });

      const dailyAssignments = [];
      for (const row of dailyRows) {
        const [inserted] = await tx
          .insert(schema.assignments)
          .values({ ...row, createdBy: user.sub })
          .returning();
        dailyAssignments.push(inserted);
      }

      let weeklyAssignment: typeof schema.assignments.$inferSelect | null = null;
      if (weeklyRow) {
        const [inserted] = await tx
          .insert(schema.assignments)
          .values({ ...weeklyRow, createdBy: user.sub })
          .returning();
        weeklyAssignment = inserted;
      }

      return { pack, assignment, dailyAssignments, weeklyAssignment };
    });

    return ok(result, 201);
  } catch (error) {
    return err(error);
  }
}
