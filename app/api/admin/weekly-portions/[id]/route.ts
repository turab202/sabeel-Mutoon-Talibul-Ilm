import { eq } from 'drizzle-orm';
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

    // Build pack update — only override fields supplied in the request.
    const packUpdate: Partial<typeof schema.weeklyPortionPacks.$inferInsert> = {};
    if (title !== undefined) packUpdate.title = title;
    if (portionLabel !== undefined) packUpdate.portionLabel = portionLabel;
    if (arabicTextSlide !== undefined) packUpdate.arabicTextSlide = arabicTextSlide;
    if (englishBookHeading !== undefined) packUpdate.englishBookHeading = englishBookHeading;
    if (weekNumber !== undefined) packUpdate.weekNumber = parseInt(weekNumber);
    if (photoStorageKey !== undefined) packUpdate.photoStorageKey = photoStorageKey;
    if (audioTitle !== undefined) packUpdate.audioTitle = audioTitle;
    if (audioStorageKey !== undefined) packUpdate.audioStorageKey = audioStorageKey;
    if (audioDurationSeconds !== undefined) packUpdate.audioDurationSeconds = parseInt(audioDurationSeconds);
    if (explanationAudioTitle !== undefined) packUpdate.explanationAudioTitle = explanationAudioTitle;
    if (explanationAudioStorageKey !== undefined) packUpdate.explanationAudioStorageKey = explanationAudioStorageKey;
    if (explanationAudioUrl !== undefined) packUpdate.explanationAudioUrl = explanationAudioUrl;
    if (explanationAudioDurationSeconds !== undefined) packUpdate.explanationAudioDurationSeconds = explanationAudioDurationSeconds;
    if (explanationNotes !== undefined) packUpdate.explanationNotes = explanationNotes;
    if (bookPageReference !== undefined) packUpdate.bookPageReference = bookPageReference;
    if (bookPdfStorageKey !== undefined) packUpdate.bookPdfStorageKey = bookPdfStorageKey;
    if (courseId !== undefined) packUpdate.courseId = courseId;
    if (mutoonId !== undefined) packUpdate.mutoonId = mutoonId;

    // Build assignment update.
    const resolvedTitle = title ?? existingAssignment?.title;
    const resolvedPortionLabel = portionLabel ?? existingAssignment?.portionLabel;
    const resolvedArabicExcerpt = arabicTextSlide
      ? arabicTextSlide.slice(0, 500)
      : existingAssignment?.arabicExcerpt;
    const resolvedWeekNumber = weekNumber ? parseInt(weekNumber) : existingAssignment?.weekNumber;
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

        const [a] = await tx
          .update(schema.assignments)
          .set(assignmentUpdate)
          .where(eq(schema.assignments.weeklyPortionId, id))
          .returning();
        updatedAssignment = a;
      }

      return { pack: updatedPack, assignment: updatedAssignment };
    });

    // After commit, clean up replaced storage objects.
    const cleanupPromises: Promise<void>[] = [];

    if (photoStorageKey && photoStorageKey !== existingPack.photoStorageKey && existingPack.photoStorageKey) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.photoStorageKey));
    }
    if (audioStorageKey && audioStorageKey !== existingPack.audioStorageKey && existingPack.audioStorageKey) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.audioStorageKey));
    }
    if (explanationAudioStorageKey && explanationAudioStorageKey !== existingPack.explanationAudioStorageKey && existingPack.explanationAudioStorageKey) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.explanationAudioStorageKey));
    }
    if (bookPdfStorageKey && bookPdfStorageKey !== existingPack.bookPdfStorageKey && existingPack.bookPdfStorageKey) {
      cleanupPromises.push(deleteFile('learning-materials', existingPack.bookPdfStorageKey));
    }

    // Best-effort cleanup — do not fail the response if storage delete errors.
    await Promise.allSettled(cleanupPromises);

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
