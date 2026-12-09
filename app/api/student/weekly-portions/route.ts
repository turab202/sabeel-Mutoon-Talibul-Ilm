import { eq, desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const rows = await db
      .select()
      .from(schema.weeklyPortionPacks)
      .where(eq(schema.weeklyPortionPacks.batchId, user.batchId))
      .orderBy(desc(schema.weeklyPortionPacks.weekNumber));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
