import { and, eq, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';
import { deleteFile } from '@/lib/storage';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;
type Category = (typeof VALID_CATEGORIES)[number];

/** PUT /api/teacher/weekly-portions/[id] — teacher edit of their own batch's pack. */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const batchIds = user.teacherBatchIds ?? [];

    const { id } = await params;

    const [existingPack] = await db
      .select()
      .from(schema.weeklyPortionPacks)
      .where(eq(schema.weeklyPortionPacks.id, id))
      .limit(1);
    if (!existingPack) throw new ApiError(404, 'Weekly portion not found');
    if (!batchIds.includes(existingPack.batchId)) {
      throw new ApiError(403, 'Batch not in your assignments');
    }

    const [existingAssignment] = await db
      .select()
      .from(schema.assignments)
      .where(eq(schema.assignments.weeklyPortionId, id))
      .limit(1);

    const body = await request.json();
    const {
      title, portionLabel, arabicTextSlide, englishBookHeading, weekNumber,
      photoStorageKey, audioTitle, audioStorageKey, audioDurationSeconds,
      explanationAudioTitle, explanationAudioStorageKey, explanationAudioUrl,
      explanationAudioDurationSeconds, explanationNotes, bookPageReference,
      bookPdfStorageKey, courseId, mutoonId, category, dueDate,
    } = body ?? {};

    if (category && !VALID_CATEGORIES.includes(category as Category)) {
      throw new ApiError(400, 'Invalid category');
    }
    const resolvedCategory: Category | undefined = category
      ? (category as Category)
      : existingAssignment?.category as Category | undefined;

    if (resolvedCategory === 'weekly_thathbeet') {
      const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, existingPack.batchId)).limit(1);
      const [settings] = await db.select().from(schema.platformSettings).where(eq(schema.platformSettings.id, 1)).limit(1);
      if (!batch || !settings) throw new ApiError(500, 'Configuration not found');
      const active = isWeeklyThathbeetActive(
        batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
        settings.weeklyThathbeetDefaultEnabled,
      );
      if (!active) throw new ApiError(403, 'Weekly thathbeet is not active for this batch');
    }

    const parsedWeek = weekNumber !== undefined ? parseInt(weekNumber) : existingPack.weekNumber;

    if (parsedWeek !== existingPack.weekNumber) {
      const [duplicate] = await db
        .select({ id: schema.weeklyPortionPacks.id })
        .from(schema.weeklyPortionPacks)
        .where(
          and(
            eq(schema.weeklyPortionPacks.batchId, existingPack.batchId),
            eq(schema.weeklyPortionPacks.weekNumber, parsedWeek),
            ne(schema.weeklyPortionPacks.id, id),
          ),
        )
        .limit(1);
      if (duplicate) {
        throw new ApiError(409, 'A weekly portion already exists for this batch and week');
      }
    }

    const packUpdate: Partial<typeof schema.weeklyPortionPacks.$inferInsert> = {};
    if (title !== undefined) packUpdate.title = title;
    if (portionLabel !== undefined) packUpdate.portionLabel = portionLabel;
    if (englishBookHeading !== undefined) packUpdate.englishBookHeading = englishBookHeading;
    if (weekNumber !== undefined) packUpdate.weekNumber = parsedWeek;
    if (photoStorageKey !== undefined) packUpdate.photoStorageKey = photoStorageKey;
    if (audioTitle !== undefined) {
      packUpdate.audioTitle =
        typeof audioTitle === 'string' && audioTitle.trim()
          ? audioTitle.trim()
          : (portionLabel ?? existingPack.portionLabel);
    }
    if (audioStorageKey !== undefined) packUpdate.audioStorageKey = audioStorageKey;
    if (audioDurationSeconds !== undefined) {
      const durationValue = Number(audioDurationSeconds);
      packUpdate.audioDurationSeconds =
        Number.isFinite(durationValue) && durationValue > 0 ? Math.round(durationValue) : 0;
    }
    if (explanationAudioTitle !== undefined) packUpdate.explanationAudioTitle = explanationAudioTitle;
    if (explanationAudioStorageKey !== undefined) packUpdate.explanationAudioStorageKey = explanationAudioStorageKey;
    if (explanationAudioUrl !== undefined) packUpdate.explanationAudioUrl = explanationAudioUrl;
    if (explanationAudioDurationSeconds !== undefined) packUpdate.explanationAudioDurationSeconds = explanationAudioDurationSeconds;
    if (explanationNotes !== undefined) packUpdate.explanationNotes = explanationNotes;
    if (bookPageReference !== undefined) packUpdate.bookPageReference = bookPageReference;
    if (bookPdfStorageKey !== undefined) packUpdate.bookPdfStorageKey = bookPdfStorageKey;
    if (courseId !== undefined) packUpdate.courseId = courseId;
    if (mutoonId !== undefined) packUpdate.mutoonId = mutoonId;
    if (arabicTextSlide !== undefined || portionLabel !== undefined) {
      packUpdate.arabicTextSlide =
        typeof arabicTextSlide === 'string' && arabicTextSlide.trim()
          ? arabicTextSlide.trim()
          : (portionLabel ?? existingPack.portionLabel);
    }

    const resolvedTitle = title ?? existingAssignment?.title;
    const resolvedPortionLabel = portionLabel ?? existingAssignment?.portionLabel;
    const resolvedSlide =
      typeof arabicTextSlide === 'string' && arabicTextSlide.trim()
        ? arabicTextSlide.trim()
        : (portionLabel ?? existingPack.portionLabel);
    const resolvedArabicExcerpt = existingAssignment
      ? resolvedSlide.slice(0, 500)
      : undefined;
    const resolvedWeekNumber = weekNumber !== undefined ? parsedWeek : existingAssignment?.weekNumber;
    const resolvedDueDate = dueDate
      ? new Date(dueDate)
      : existingAssignment?.dueDate
        ? new Date(existingAssignment.dueDate)
        : undefined;

    const result = await db.transaction(async (tx) => {
      const [updatedPack] = await tx
        .update(schema.weeklyPortionPacks)
        .set(packUpdate)
        .where(eq(schema.weeklyPortionPacks.id, id))
        .returning();

      let updatedAssignment = existingAssignment;
      if (existingAssignment) {
        const assignmentUpdate: Partial<typeof schema.assignments.$inferInsert> = {};
        if (resolvedTitle !== undefined) assignmentUpdate.title = resolvedTitle;
        if (resolvedPortionLabel !== undefined) assignmentUpdate.portionLabel = resolvedPortionLabel;
        if (resolvedArabicExcerpt !== undefined) assignmentUpdate.arabicExcerpt = resolvedArabicExcerpt;
        if (resolvedCategory !== undefined) assignmentUpdate.category = resolvedCategory;
        if (resolvedDueDate !== undefined) assignmentUpdate.dueDate = resolvedDueDate;
        if (resolvedWeekNumber !== undefined) assignmentUpdate.weekNumber = resolvedWeekNumber;
        if (courseId !== undefined) assignmentUpdate.courseId = courseId;
        if (mutoonId !== undefined) assignmentUpdate.mutoonId = mutoonId;

        const [a] = await tx
          .update(schema.assignments)
          .set(assignmentUpdate)
          .where(eq(schema.assignments.weeklyPortionId, id))
          .returning();
        updatedAssignment = a;
      }

      return { pack: updatedPack, assignment: updatedAssignment };
    });

    const cleanupPromises: Promise<void>[] = [];
    const detachOrReplace = (
      incoming: unknown,
      oldKey: string | null,
    ): oldKey is string =>
      Boolean(oldKey) && incoming !== undefined && incoming !== oldKey;

    if (detachOrReplace(photoStorageKey, existingPack.photoStorageKey)) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.photoStorageKey));
    }
    if (detachOrReplace(audioStorageKey, existingPack.audioStorageKey)) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.audioStorageKey));
    }
    if (detachOrReplace(explanationAudioStorageKey, existingPack.explanationAudioStorageKey)) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.explanationAudioStorageKey));
    }
    if (detachOrReplace(bookPdfStorageKey, existingPack.bookPdfStorageKey)) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.bookPdfStorageKey));
    }

    await Promise.allSettled(cleanupPromises);

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
