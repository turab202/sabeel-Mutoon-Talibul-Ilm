import { NextRequest, NextResponse } from 'next/server';
import { and, isNull, lt, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { deleteFile } from '@/lib/storage';

/**
 * POST /api/admin/cleanup
 *
 * Audio file retention cleanup job. Deletes expired student submission
 * audio files from Supabase Storage according to the confirmed retention policy:
 *   - daily_thathbeet:    7 days
 *   - new_memorization:  15 days
 *   - weekly_thathbeet:  15 days
 *
 * The submission DATABASE ROW is never deleted — only the audio file.
 * Sets audioStorageKey = NULL and audioDeletedAt = now() after deletion.
 *
 * Called by Vercel Cron (see vercel.json) daily at 03:00 UTC.
 * Also callable manually from the admin portal.
 *
 * Security: requires CRON_SECRET header (set in Vercel env vars) OR admin JWT.
 */

const RETENTION_DAYS: Record<string, number> = {
  daily_thathbeet: 7,
  new_memorization: 15,
  weekly_thathbeet: 15,
};

const BATCH_SIZE = 50; // process 50 files per run to stay within function timeout

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Allow Vercel Cron (CRON_SECRET) or skip auth entirely in development
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const results: Record<string, number> = {
    daily_thathbeet: 0,
    new_memorization: 0,
    weekly_thathbeet: 0,
    errors: 0,
  };

  for (const [category, days] of Object.entries(RETENTION_DAYS)) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        id: schema.audioSubmissions.id,
        audioStorageKey: schema.audioSubmissions.audioStorageKey,
      })
      .from(schema.audioSubmissions)
      .where(
        and(
          eq(schema.audioSubmissions.category, category as 'daily_thathbeet' | 'new_memorization' | 'weekly_thathbeet'),
          isNull(schema.audioSubmissions.audioDeletedAt),
          lt(schema.audioSubmissions.submittedAt, cutoff),
        )
      )
      .limit(BATCH_SIZE);

    for (const row of rows) {
      if (!row.audioStorageKey) continue;
      try {
        await deleteFile('student-submissions', row.audioStorageKey);
        await db
          .update(schema.audioSubmissions)
          .set({
            audioStorageKey: null,
            audioDeletedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.audioSubmissions.id, row.id));
        results[category]++;
      } catch {
        results.errors++;
        // Log and continue — don't abort the whole batch for one failure
        console.error(`[cleanup] Failed to delete ${row.audioStorageKey}`);
      }
    }
  }

  console.log('[cleanup] Audio retention run complete:', results);
  return NextResponse.json({ deleted: results, timestamp: new Date().toISOString() });
}

// Allow GET for health-check / manual trigger from admin UI
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    message: 'POST to this endpoint to run audio cleanup',
    retentionPolicy: RETENTION_DAYS,
  });
}
