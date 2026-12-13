import { eq, and, desc, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

const VALID_SOURCES = ['browser_mic', 'audio_upload', 'none'] as const;
type RecordingSource = (typeof VALID_SOURCES)[number];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const rows = await db
      .select()
      .from(schema.audioSubmissions)
      .where(and(
        eq(schema.audioSubmissions.studentId, user.sub),
        eq(schema.audioSubmissions.batchId, user.batchId),
      ))
      .orderBy(desc(schema.audioSubmissions.submittedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');
    const batchId = user.batchId;

    const body = await request.json();
    const { assignmentId, durationSeconds, recordingSource, storageKey } = body ?? {};

    if (!assignmentId || typeof assignmentId !== 'string') throw new ApiError(400, 'assignmentId is required');
    if (typeof durationSeconds !== 'number' || durationSeconds < 0) {
      throw new ApiError(400, 'durationSeconds must be a non-negative number');
    }
    if (!VALID_SOURCES.includes(recordingSource as RecordingSource)) {
      throw new ApiError(400, 'recordingSource must be browser_mic, audio_upload, or none');
    }

    const [assignment] = await db
      .select()
      .from(schema.assignments)
      .where(eq(schema.assignments.id, assignmentId))
      .limit(1);
    if (!assignment) throw new ApiError(404, 'Assignment not found');
    if (assignment.batchId !== batchId) throw new ApiError(403, 'Assignment not in your batch');

    if (assignment.category === 'weekly_thathbeet') {
      const [batch] = await db
        .select()
        .from(schema.batches)
        .where(eq(schema.batches.id, batchId))
        .limit(1);
      if (!batch) throw new ApiError(500, 'Batch not found');
      const [settings] = await db
        .select()
        .from(schema.platformSettings)
        .where(eq(schema.platformSettings.id, 1))
        .limit(1);
      if (!settings) throw new ApiError(500, 'Platform settings not found');
      const active = isWeeklyThathbeetActive(batch.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled', settings.weeklyThathbeetDefaultEnabled);
      if (!active) throw new ApiError(403, 'Weekly thathbeet is not active for this batch');
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    // No resubmission (user decision Q2): an existing row for this student +
    // assignment pair is rejected with 409; the unique constraint is the
    // race-safe backstop for simultaneous first-time submissions.
    const [existing] = await db
      .select({ id: schema.audioSubmissions.id })
      .from(schema.audioSubmissions)
      .where(and(
        eq(schema.audioSubmissions.studentId, user.sub),
        eq(schema.audioSubmissions.assignmentId, assignmentId),
      ))
      .limit(1);
    if (existing) throw new ApiError(409, 'Assignment already submitted — resubmission is not allowed');

    // Mark is computed once at submission time: 1.0 on time, 0.5 late.
    const dueDate = assignment.dueDate;
    const mark = now <= dueDate ? '1.0' : '0.5';

    let row;
    try {
      [row] = await db
        .insert(schema.audioSubmissions)
        .values({
          assignmentId,
          studentId: user.sub,
          batchId,
          category: assignment.category,
          mutoonTitle: assignment.title,
          portionLabel: assignment.portionLabel,
          status: 'submitted',
          durationSeconds: durationSeconds ?? 0,
          assignedDate: assignment.assignedDate,
          submissionDate: today,
          submittedAt: now,
          recordingSource: recordingSource as RecordingSource,
          audioStorageKey: storageKey ?? null,
          attemptNumber: 1,
          dueDate,
          mark,
        })
        .returning();
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : '';
      if (msg.includes('unique') || msg.includes('duplicate')) {
        throw new ApiError(409, 'Assignment already submitted — resubmission is not allowed');
      }
      throw dbErr;
    }

    // Fresh insert by construction — credit the counter exactly once.
    await db
      .update(schema.studentProfiles)
      .set({ completedAssignments: sql`${schema.studentProfiles.completedAssignments} + 1` })
      .where(eq(schema.studentProfiles.id, user.sub));

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
