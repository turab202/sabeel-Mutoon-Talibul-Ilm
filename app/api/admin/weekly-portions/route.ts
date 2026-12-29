import { desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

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

    if (!batchId || !courseId || !mutoonId || !weekNumber || !title || !portionLabel ||
        !publishedAt || !teacherName || !arabicTextSlide || !audioTitle ||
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
