import { eq, asc, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const { courseId } = await params;

    const [course] = await db
      .select({ id: schema.courses.id, batchId: schema.courses.batchId })
      .from(schema.courses)
      .where(eq(schema.courses.id, courseId))
      .limit(1);
    if (!course) throw new ApiError(404, 'Course not found');
    if (course.batchId !== user.batchId) throw new ApiError(403, 'Access denied');

    const lessons = await db
      .select()
      .from(schema.lessons)
      .where(eq(schema.lessons.courseId, courseId))
      .orderBy(asc(schema.lessons.orderIndex));

    const lessonIds = lessons.map((l) => l.id);
    const allMaterials =
      lessonIds.length > 0
        ? await db
            .select()
            .from(schema.lessonMaterials)
            .where(inArray(schema.lessonMaterials.lessonId, lessonIds))
            .orderBy(asc(schema.lessonMaterials.orderIndex))
        : [];

    const materialsMap: Record<string, typeof allMaterials> = {};
    for (const material of allMaterials) {
      if (!materialsMap[material.lessonId]) materialsMap[material.lessonId] = [];
      materialsMap[material.lessonId].push(material);
    }

    return ok(lessons.map((l) => ({ ...l, materials: materialsMap[l.id] ?? [] })));
  } catch (error) {
    return err(error);
  }
}
