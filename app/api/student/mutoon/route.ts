import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const [batch] = await db
      .select({ currentMutoonId: schema.batches.currentMutoonId })
      .from(schema.batches)
      .where(eq(schema.batches.id, user.batchId))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    // Batches still on their first matn have no completed mutoon yet — that is
    // a normal state, so completed is simply an empty list.
    const completed = await db
      .select({ mutoon: schema.mutoonBooks, completedAt: schema.batchCompletedMutoon.completedAt })
      .from(schema.batchCompletedMutoon)
      .innerJoin(schema.mutoonBooks, eq(schema.batchCompletedMutoon.mutoonId, schema.mutoonBooks.id))
      .where(eq(schema.batchCompletedMutoon.batchId, user.batchId));

    let current = null;
    if (batch.currentMutoonId) {
      const [book] = await db
        .select()
        .from(schema.mutoonBooks)
        .where(eq(schema.mutoonBooks.id, batch.currentMutoonId))
        .limit(1);
      current = book ?? null;
    }

    return ok({
      current,
      completed: completed.map((c) => ({ ...c.mutoon, completedAt: c.completedAt })),
    });
  } catch (error) {
    return err(error);
  }
}
