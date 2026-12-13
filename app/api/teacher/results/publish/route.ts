import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const body = await request.json();
    const { batchId, courseId } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!courseId) throw new ApiError(400, 'courseId is required');

    const today = new Date().toISOString().slice(0, 10);
    const updated = await db
      .update(schema.studentResultRecords)
      .set({ status: 'published', publishedAt: today, publishedBy: user.sub })
      .where(
        and(
          eq(schema.studentResultRecords.batchId, batchId),
          eq(schema.studentResultRecords.courseId, courseId),
          eq(schema.studentResultRecords.status, 'draft'),
        ),
      )
      .returning();

    return ok({ published: updated.length });
  } catch (error) {
    return err(error);
  }
}
