import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    // Always read from DB — no caching — so live edits take effect immediately
    const [config] = await db
      .select()
      .from(schema.batchScoringConfigs)
      .where(eq(schema.batchScoringConfigs.batchId, id))
      .limit(1);

    if (!config) throw new ApiError(404, 'Scoring config not found');
    return ok(config);
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { maxWrittenExam, maxOralExam, maxNewMemorization, maxLiveRecital,
      maxWeeklyThathbeet, examPassPercentage, recitalCalculationMethod,
      recitalConvertTarget, maxThathbeet, maxRecitalSessions,
      useThathbeet, useNewMemorization, useLiveRecital, useWeeklyThathbeet, useWrittenExam, useOralExam } = body ?? {};

    // Live-edit: writes directly to DB, takes effect immediately on next read
    const [updated] = await db
      .update(schema.batchScoringConfigs)
      .set({
        ...(maxWrittenExam !== undefined && { maxWrittenExam: String(maxWrittenExam) }),
        ...(maxOralExam !== undefined && { maxOralExam: String(maxOralExam) }),
        ...(maxNewMemorization !== undefined && { maxNewMemorization: String(maxNewMemorization) }),
        ...(maxLiveRecital !== undefined && { maxLiveRecital: String(maxLiveRecital) }),
        ...(maxWeeklyThathbeet !== undefined && { maxWeeklyThathbeet: String(maxWeeklyThathbeet) }),
        ...(maxThathbeet !== undefined && { maxThathbeet: String(maxThathbeet) }),
        ...(maxRecitalSessions !== undefined && { maxRecitalSessions: parseInt(maxRecitalSessions) }),
        ...(examPassPercentage !== undefined && { examPassPercentage: parseInt(examPassPercentage) }),
        ...(recitalCalculationMethod !== undefined && { recitalCalculationMethod }),
        ...(recitalConvertTarget !== undefined && { recitalConvertTarget: recitalConvertTarget ? String(recitalConvertTarget) : null }),
        ...(useThathbeet !== undefined && { useThathbeet }),
        ...(useNewMemorization !== undefined && { useNewMemorization }),
        ...(useLiveRecital !== undefined && { useLiveRecital }),
        ...(useWeeklyThathbeet !== undefined && { useWeeklyThathbeet }),
        ...(useWrittenExam !== undefined && { useWrittenExam }),
        ...(useOralExam !== undefined && { useOralExam }),
        updatedAt: new Date(),
      })
      .where(eq(schema.batchScoringConfigs.batchId, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Scoring config not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
