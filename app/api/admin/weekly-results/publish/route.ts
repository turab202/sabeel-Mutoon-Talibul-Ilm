import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'publish_results'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { batchId, weekNumber } = body ?? {};

    if (!batchId) throw new ApiError(400, 'batchId is required');

    const today = new Date().toISOString().slice(0, 10);
    const updated = await db
      .update(schema.weeklyResultRecords)
      .set({ status: 'published', publishedAt: today })
      .where(
        and(
          eq(schema.weeklyResultRecords.batchId, batchId),
          weekNumber ? eq(schema.weeklyResultRecords.weekNumber, parseInt(weekNumber)) : undefined,
          eq(schema.weeklyResultRecords.status, 'draft'),
        ),
      )
      .returning();

    return ok({ published: updated.length });
  } catch (error) {
    return err(error);
  }
}
