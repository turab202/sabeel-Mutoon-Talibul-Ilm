import { sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

const CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;

/**
 * Count-only aggregate view over audio_submissions. Never exposes audio
 * storage keys or signed URLs — admins see volumes, not recordings.
 */
export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const grouped = await db
      .select({
        batchId: schema.audioSubmissions.batchId,
        category: schema.audioSubmissions.category,
        status: schema.audioSubmissions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(schema.audioSubmissions)
      .groupBy(schema.audioSubmissions.batchId, schema.audioSubmissions.category, schema.audioSubmissions.status);

    const batches = await db
      .select({ id: schema.batches.id, code: schema.batches.code })
      .from(schema.batches);

    const codeById = new Map(batches.map((b) => [b.id, b.code]));
    const perBatch = new Map<string, {
      batchId: string; batchCode: string; totalSubmissions: number;
      submittedCount: number; notSubmittedCount: number;
      byCategory: Record<string, { submitted: number; notSubmitted: number }>;
    }>();

    for (const row of grouped) {
      const entry = perBatch.get(row.batchId) ?? {
        batchId: row.batchId,
        batchCode: codeById.get(row.batchId) ?? '',
        totalSubmissions: 0,
        submittedCount: 0,
        notSubmittedCount: 0,
        byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, { submitted: 0, notSubmitted: 0 }])),
      };
      entry.totalSubmissions += row.count;
      if (row.status === 'submitted') entry.submittedCount += row.count;
      else entry.notSubmittedCount += row.count;
      const cat = entry.byCategory[row.category];
      if (cat) {
        if (row.status === 'submitted') cat.submitted += row.count;
        else cat.notSubmitted += row.count;
      }
      perBatch.set(row.batchId, entry);
    }

    return ok([...perBatch.values()]);
  } catch (error) {
    return err(error);
  }
}
