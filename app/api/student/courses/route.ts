import { eq, asc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const courses = await db
      .select()
      .from(schema.courses)
      .where(eq(schema.courses.batchId, user.batchId))
      .orderBy(asc(schema.courses.createdAt));

    return ok(courses);
  } catch (error) {
    return err(error);
  }
}
