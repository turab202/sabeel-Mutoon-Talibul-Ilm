import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;
type Category = (typeof VALID_CATEGORIES)[number];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.weeklyPortionPacks)
      .where(inArray(schema.weeklyPortionPacks.batchId, ids))
      .orderBy(desc(schema.weeklyPortionPacks.weekNumber));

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
    const {
      batchId, mutoonId, courseId: clientCourseId, weekNumber, title, portionLabel, publishedAt,
      teacherName, arabicTextSlide, audioTitle, audioDurationSeconds, explanationNotes,
      englishBookHeading, photoStorageKey, audioStorageKey, explanationAudioTitle,
      explanationAudioStorageKey, explanationAudioDurationSeconds, bookPageReference,
      explanationAudioUrl, bookPdfStorageKey, category, dueDate,
    } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!mutoonId || !weekNumber || !title || !portionLabel || !publishedAt ||
        !teacherName || !arabicTextSlide || !audioTitle ||
        audioDurationSeconds === undefined || !explanationNotes) {
      throw new ApiError(400, 'Missing required fields');
    }

    if (category && !VALID_CATEGORIES.includes(category as Category)) {
      throw new ApiError(400, 'Invalid category');
    }
    const resolvedCategory: Category = VALID_CATEGORIES.includes(category as Category)
      ? (category as Category)
      : 'new_memorization';

    if (resolvedCategory === 'weekly_thathbeet') {
      const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, batchId)).limit(1);
      const [settings] = await db.select().from(schema.platformSettings).where(eq(schema.platformSettings.id, 1)).limit(1);
      if (!batch || !settings) throw new ApiError(500, 'Configuration not found');
      const active = isWeeklyThathbeetActive(
        batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
        settings.weeklyThathbeetDefaultEnabled,
      );
      if (!active) throw new ApiError(403, 'Weekly thathbeet is not active for this batch');
    }

    // Resolve courseId server-side when client omits it (or sent batchId as workaround).
    // The courses table has a unique constraint on (batchId, mutoonId).
    let courseId = clientCourseId;
    if (!courseId || courseId === batchId) {
      const [course] = await db
        .select({ id: schema.courses.id })
        .from(schema.courses)
        .where(and(eq(schema.courses.batchId, batchId), eq(schema.courses.mutoonId, mutoonId)))
        .limit(1);
      if (!course) {
        throw new ApiError(400, 'No course found for this batch and mutoon — please ask an admin to create the course first');
      }
      courseId = course.id;
    }

    const result = await db.transaction(async (tx) => {
      const [pack] = await tx
        .insert(schema.weeklyPortionPacks)
        .values({
          batchId, courseId, mutoonId, weekNumber: parseInt(weekNumber),
          title, portionLabel, publishedAt, teacherName, arabicTextSlide,
          englishBookHeading: englishBookHeading ?? null,
          audioTitle, audioStorageKey: audioStorageKey ?? null,
          audioDurationSeconds: parseInt(audioDurationSeconds),
          explanationAudioTitle: explanationAudioTitle ?? null,
          explanationAudioStorageKey: explanationAudioStorageKey ?? null,
          explanationAudioUrl: explanationAudioUrl ?? null,
          explanationAudioDurationSeconds: explanationAudioDurationSeconds ?? null,
          explanationNotes,
          bookPageReference: bookPageReference ?? null,
          bookPdfStorageKey: bookPdfStorageKey ?? null,
          photoStorageKey: photoStorageKey ?? null,
        })
        .returning();

      const [assignment] = await tx
        .insert(schema.assignments)
        .values({
          batchId, courseId, mutoonId,
          category: resolvedCategory, source: 'weekly_portion',
          cadence: 'weekly_once', title, portionLabel,
          arabicExcerpt: arabicTextSlide.slice(0, 500),
          assignedDate: publishedAt,
          dueDate: dueDate ? new Date(dueDate) : new Date(publishedAt),
          weekNumber: parseInt(weekNumber),
          weeklyPortionId: pack.id,
          createdBy: user.sub,
        })
        .returning();

      return { pack, assignment };
    });

    return ok(result, 201);
  } catch (error) {
    return err(error);
  }
}
