import { eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const batchIds = user.teacherBatchIds;
    if (!batchIds || batchIds.length === 0) throw new ApiError(400, 'No batches assigned');

    const exams = await db
      .select()
      .from(schema.examinations)
      .where(inArray(schema.examinations.batchId, batchIds));

    // For each exam, attach a participation summary (counts by status)
    const result = await Promise.all(
      exams.map(async (exam) => {
        const counts = await db
          .select({
            status: schema.examSessions.status,
            count: sql<number>`count(*)::int`,
          })
          .from(schema.examSessions)
          .where(eq(schema.examSessions.examinationId, exam.id))
          .groupBy(schema.examSessions.status);

        const summary: Record<string, number> = {};
        for (const row of counts) summary[row.status] = row.count;

        return { ...exam, participationSummary: summary };
      }),
    );

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
