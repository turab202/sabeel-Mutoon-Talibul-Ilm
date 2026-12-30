import { and, asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

/** GET /api/teacher/mutoon — mutoon books referenced by the teacher's batch courses. */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const courses = await db
      .select({ mutoonId: schema.courses.mutoonId })
      .from(schema.courses)
      .where(and(inArray(schema.courses.batchId, ids), eq(schema.courses.isAssigned, true)));
    const mutoonIds = [...new Set(courses.map((c) => c.mutoonId))];
    if (mutoonIds.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.mutoonBooks)
      .where(inArray(schema.mutoonBooks.id, mutoonIds))
      .orderBy(asc(schema.mutoonBooks.displayOrder), asc(schema.mutoonBooks.title));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
