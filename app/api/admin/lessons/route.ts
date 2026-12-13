import { asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const courseIdFilter = searchParams.get('courseId');

    const lessons = await db
      .select()
      .from(schema.lessons)
      .where(courseIdFilter ? eq(schema.lessons.courseId, courseIdFilter) : undefined)
      .orderBy(asc(schema.lessons.orderIndex));

    if (lessons.length === 0) return ok([]);

    const materials = await db
      .select()
      .from(schema.lessonMaterials)
      .where(inArray(
        schema.lessonMaterials.lessonId,
        lessons.map((l) => l.id),
      ))
      .orderBy(asc(schema.lessonMaterials.orderIndex));

    const byLesson: Record<string, unknown[]> = {};
    for (const m of materials) {
      (byLesson[m.lessonId] ??= []).push(m);
    }

    return ok(lessons.map((l) => ({ ...l, materials: byLesson[l.id] ?? [] })));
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
    const { courseId, mutoonId, orderIndex, title, arabicTitle, assignedPortion, materials } = body ?? {};

    if (!courseId || !mutoonId || typeof orderIndex !== 'number' || !title || !arabicTitle || !assignedPortion) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [lesson] = await db
      .insert(schema.lessons)
      .values({ courseId, mutoonId, orderIndex, title, arabicTitle, assignedPortion })
      .returning();

    if (Array.isArray(materials) && materials.length > 0) {
      const rows = materials
        .filter((m: Record<string, unknown>) => m.type && m.title)
        .map((m: Record<string, unknown>, i: number) => ({
          lessonId: lesson.id,
          type: m.type as string,
          title: m.title as string,
          description: (m.description as string) ?? null,
          arabicContent: (m.arabicContent as string) ?? null,
          storageKey: (m.storageKey as string) ?? null,
          pageReference: (m.pageReference as string) ?? null,
          orderIndex: typeof m.orderIndex === 'number' ? m.orderIndex : i,
        }));
      if (rows.length > 0) await db.insert(schema.lessonMaterials).values(rows);
    }

    return ok(lesson, 201);
  } catch (error) {
    return err(error);
  }
}
