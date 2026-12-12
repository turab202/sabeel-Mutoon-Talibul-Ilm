import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog, isSessionExpired } from '@/lib/exam-helpers';

const COMPLETED_STATUSES = ['submitted', 'graded', 'timed_out'] as const;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');
    const { id } = await params;

    const [exam] = await db.select().from(schema.examinations).where(eq(schema.examinations.id, id)).limit(1);
    if (!exam) throw new ApiError(404, 'Examination not found');
    if (exam.availabilityStatus !== 'open') throw new ApiError(403, 'Examination is not currently open');

    const [paper] = await db
      .select()
      .from(schema.examPapers)
      .where(and(eq(schema.examPapers.examinationId, id), eq(schema.examPapers.status, 'published')))
      .limit(1);
    if (!paper) throw new ApiError(404, 'No published exam paper found for this examination');

    const [elig] = await db
      .select()
      .from(schema.examEligibility)
      .where(and(eq(schema.examEligibility.examinationId, id), eq(schema.examEligibility.studentId, user.sub)))
      .limit(1);
    if (!elig || !elig.isEligible) throw new ApiError(403, 'You are not eligible for this examination');

    const existingSessions = await db
      .select()
      .from(schema.examSessions)
      .where(and(eq(schema.examSessions.examinationId, id), eq(schema.examSessions.studentId, user.sub)));

    const activeSession = existingSessions.find((s) => s.status === 'in_progress');
    if (activeSession) {
      if (!isSessionExpired(activeSession)) {
        return ok({ sessionId: activeSession.id, expiresAt: activeSession.expiresAt, attemptNumber: activeSession.attemptNumber });
      }
      await db.update(schema.examSessions).set({ status: 'timed_out', updatedAt: new Date() }).where(eq(schema.examSessions.id, activeSession.id));
      throw new ApiError(403, 'Examination time has expired');
    }

    const completedCount = existingSessions.filter((s) =>
      (COMPLETED_STATUSES as readonly string[]).includes(s.status),
    ).length;
    if (completedCount >= paper.allowedAttempts) throw new ApiError(403, 'No remaining attempts for this examination');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + paper.durationMinutes * 60 * 1000);

    const [session] = await db
      .insert(schema.examSessions)
      .values({
        examinationId: id,
        paperId: paper.id,
        studentId: user.sub,
        batchId: user.batchId,
        status: 'in_progress',
        startedAt: now,
        expiresAt,
        attemptNumber: existingSessions.length + 1,
      })
      .returning();

    await writeAuditLog({ db, examinationId: id, actorId: user.sub, action: 'session_started', resourceType: 'exam_session', resourceId: session.id });
    return ok({ sessionId: session.id, expiresAt: session.expiresAt, attemptNumber: session.attemptNumber });
  } catch (error) {
    return err(error);
  }
}
