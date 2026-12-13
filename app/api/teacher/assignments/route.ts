import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const categoryFilter = searchParams.get('category');
    const weekFilter = searchParams.get('weekNumber');

    const batchIds = batchIdFilter ? (ids.includes(batchIdFilter) ? [batchIdFilter] : []) : ids;
    if (batchIds.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.assignments)
      .where(
        and(
          inArray(schema.assignments.batchId, batchIds),
          categoryFilter ? eq(schema.assignments.category, categoryFilter) : undefined,
          weekFilter ? eq(schema.assignments.weekNumber, parseInt(weekFilter)) : undefined,
        ),
      )
      .orderBy(desc(schema.assignments.assignedDate));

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
    const { batchId, mutoonId, courseId, lessonId, category, title, portionLabel,
      arabicExcerpt, dueDate, weekNumber, cadence, assignedDate, dayLabel } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!VALID_CATEGORIES.includes(category)) throw new ApiError(400, 'Invalid category');
    if (!mutoonId || !courseId || !title || !portionLabel || !arabicExcerpt || !dueDate || !weekNumber) {
      throw new ApiError(400, 'Missing required fields');
    }

    if (category === 'weekly_thathbeet') {
      const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, batchId)).limit(1);
      const [settings] = await db.select().from(schema.platformSettings).where(eq(schema.platformSettings.id, 1)).limit(1);
      if (!batch || !settings) throw new ApiError(500, 'Configuration not found');
      const active = isWeeklyThathbeetActive(
        batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
        settings.weeklyThathbeetDefaultEnabled,
      );
      if (!active) throw new ApiError(403, 'Weekly thathbeet is not active for this batch');
    }

    const [row] = await db
      .insert(schema.assignments)
      .values({
        batchId, mutoonId, courseId, lessonId: lessonId ?? null,
        category, source: 'teacher_created',
        cadence: cadence ?? (category === 'daily_thathbeet' ? 'daily' : 'weekly_once'),
        title, portionLabel, arabicExcerpt,
        assignedDate: assignedDate ?? new Date().toISOString().slice(0, 10),
        dayLabel: dayLabel ?? null,
        dueDate: new Date(dueDate),
        weekNumber: parseInt(weekNumber),
        createdBy: user.sub,
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
