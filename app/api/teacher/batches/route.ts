import { count, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const batches = await db
      .select()
      .from(schema.batches)
      .where(inArray(schema.batches.id, ids));

    const scoringConfigs = await db
      .select()
      .from(schema.batchScoringConfigs)
      .where(inArray(schema.batchScoringConfigs.batchId, ids));

    const studentCounts = await db
      .select({ batchId: schema.studentProfiles.batchId, n: count() })
      .from(schema.studentProfiles)
      .where(inArray(schema.studentProfiles.batchId, ids))
      .groupBy(schema.studentProfiles.batchId);

    const configMap = Object.fromEntries(scoringConfigs.map((c) => [c.batchId, c]));
    const countMap = Object.fromEntries(studentCounts.map((c) => [c.batchId, Number(c.n)]));
    const result = batches.map((b) => ({
      ...b,
      scoringConfig: configMap[b.id] ?? null,
      studentCount: countMap[b.id] ?? 0,
    }));

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
