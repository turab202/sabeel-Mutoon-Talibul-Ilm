import { and, asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

/** GET /api/teacher/courses — assigned course rows for the teacher's batches. */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.courses)
      .where(and(inArray(schema.courses.batchId, ids), eq(schema.courses.isAssigned, true)))
      .orderBy(asc(schema.courses.batchId), asc(schema.courses.orderIndex), asc(schema.courses.createdAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
