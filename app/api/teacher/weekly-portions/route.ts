import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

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
    const { batchId, courseId, mutoonId, weekNumber, title, portionLabel, publishedAt,
      teacherName, arabicTextSlide, audioTitle, audioDurationSeconds, explanationNotes,
      englishBookHeading, photoStorageKey, audioStorageKey, explanationAudioTitle,
      explanationAudioStorageKey, explanationAudioDurationSeconds, bookPageReference, dueDate } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!courseId || !mutoonId || !weekNumber || !title || !portionLabel || !publishedAt ||
        !teacherName || !arabicTextSlide || !audioTitle || audioDurationSeconds === undefined || !explanationNotes) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [pack] = await db
      .insert(schema.weeklyPortionPacks)
      .values({
        batchId, courseId, mutoonId, weekNumber: parseInt(weekNumber),
        title, portionLabel, publishedAt, teacherName, arabicTextSlide,
        englishBookHeading: englishBookHeading ?? null,
        audioTitle, audioStorageKey: audioStorageKey ?? null,
        audioDurationSeconds: parseInt(audioDurationSeconds),
        explanationAudioTitle: explanationAudioTitle ?? null,
        explanationAudioStorageKey: explanationAudioStorageKey ?? null,
        explanationAudioDurationSeconds: explanationAudioDurationSeconds ?? null,
        explanationNotes, bookPageReference: bookPageReference ?? null,
        photoStorageKey: photoStorageKey ?? null,
      })
      .returning();

    // Auto-create new_memorization assignment
    const [assignment] = await db
      .insert(schema.assignments)
      .values({
        batchId, courseId, mutoonId,
        category: 'new_memorization', source: 'weekly_portion',
        cadence: 'weekly_once', title, portionLabel,
        arabicExcerpt: arabicTextSlide.slice(0, 500),
        assignedDate: publishedAt,
        dueDate: dueDate ? new Date(dueDate) : new Date(publishedAt),
        weekNumber: parseInt(weekNumber),
        weeklyPortionId: pack.id,
        createdBy: user.sub,
      })
      .returning();

    return ok({ pack, assignment }, 201);
  } catch (error) {
    return err(error);
  }
}
