import { and, eq, ne } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { isWeeklyThathbeetActive } from '@/lib/scoring';
import { deleteFile } from '@/lib/storage';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;
type Category = (typeof VALID_CATEGORIES)[number];

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;

    // Load existing pack for 404 check and old key capture.
    const [existingPack] = await db
      .select()
      .from(schema.weeklyPortionPacks)
      .where(eq(schema.weeklyPortionPacks.id, id))
      .limit(1);
    if (!existingPack) throw new ApiError(404, 'Weekly portion not found');

    // Load existing linked assignment.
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

    // Duplicate-week guard when the edit moves the pack to another week.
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

    // Build pack update — only override fields supplied in the request. Explicit
    // null values detach the asset (clear the storage key) so replaced uploads do
    // not linger as stale student-facing assets.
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
    // arabicTextSlide is optional: fall back to the portion label when cleared.
    if (arabicTextSlide !== undefined || portionLabel !== undefined) {
      packUpdate.arabicTextSlide =
        typeof arabicTextSlide === 'string' && arabicTextSlide.trim()
          ? arabicTextSlide.trim()
          : (portionLabel ?? existingPack.portionLabel);
    }

    // Build assignment update — mirrors pack changes and keeps the linked row's
    // course/mutoon pointers in sync with the pack.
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

    // After commit, clean up replaced or detached storage objects. A field set to
    // explicit null (detach) or to a new key (replace) retires the old object.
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

    // Best-effort cleanup — do not fail the response if storage delete errors.
    await Promise.allSettled(cleanupPromises);

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
