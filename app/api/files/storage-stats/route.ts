import { eq } from 'drizzle-orm';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

const BUCKETS = ['student-submissions', 'learning-materials'];
const TOTAL_CAPACITY_BYTES = 1073741824; // Supabase free tier: 1 GB storage

interface StorageEntry {
  id: string | null;
  name: string;
  metadata?: { size?: number };
}

/**
 * Sums object sizes across a bucket by walking its folder tree. Entries with a
 * non-null id are files (metadata.size); null-id entries are folders to recurse
 * into. Depth is capped because object keys are at most a few levels deep.
 */
async function bucketUsedBytes(client: SupabaseClient, bucket: string): Promise<number> {
  const walk = async (prefix: string, depth: number): Promise<number> => {
    if (depth > 4) return 0;
    let total = 0;
    let offset = 0;
    for (;;) {
      const { data, error } = await client.storage
        .from(bucket)
        .list(prefix, { limit: 100, offset });
      if (error || !data) return total;
      for (const raw of data as unknown as StorageEntry[]) {
        if (raw.id != null) {
          total += raw.metadata?.size ?? 0;
        } else if (depth < 4) {
          const next = prefix ? `${prefix}/${raw.name}` : raw.name;
          total += await walk(next, depth + 1);
        }
      }
      if (data.length < 100) break;
      offset += 100;
    }
    return total;
  };
  return walk('', 0);
}

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new ApiError(500, 'Supabase storage is not configured');
    }
    const client = createClient(url, serviceKey, { auth: { persistSession: false } });

    let usedBytes = 0;
    for (const bucket of BUCKETS) {
      usedBytes += await bucketUsedBytes(client, bucket);
    }

    const [settings] = await db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.id, 1))
      .limit(1);
    const cleanupThresholdPercent = settings?.storageCleanupThresholdPercent ?? 80;

    const usedPercent = Math.round((usedBytes / TOTAL_CAPACITY_BYTES) * 1000) / 10;

    return ok({
      totalCapacityBytes: TOTAL_CAPACITY_BYTES,
      usedBytes,
      usedPercent,
      cleanupThresholdPercent,
      wouldTriggerCleanup: usedPercent >= cleanupThresholdPercent,
    });
  } catch (error) {
    return err(error);
  }
}
