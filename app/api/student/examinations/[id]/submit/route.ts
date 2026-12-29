import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog, isSessionExpired, autoGradeSession } from '@/lib/exam-helpers';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    const { id } = await params;

    const [session] = await db
      .select()
      .from(schema.examSessions)
      .where(
        and(
          eq(schema.examSessions.examinationId, id),
          eq(schema.examSessions.studentId, user.sub),
          eq(schema.examSessions.status, 'in_progress'),
        ),
      )
      .limit(1);
    if (!session) throw new ApiError(404, 'No active session found');

    // Determine if this is an auto-submit (timeout) or manual
    let autoSubmit = false;
    if (isSessionExpired(session)) {
      autoSubmit = true;
    } else {
      let body: { confirm?: boolean } = {};
      try { body = await request.json(); } catch { /* empty body is acceptable for timeout path */ }
      if (!body?.confirm) throw new ApiError(400, 'confirm: true is required to submit');
    }

    const now = new Date();
    await db
      .update(schema.examSessions)
      .set({ status: 'submitted', submittedAt: now, autoSubmitted: autoSubmit, updatedAt: now })
      .where(eq(schema.examSessions.id, session.id));

    await writeAuditLog({
      db, examinationId: id, actorId: user.sub,
      action: 'session_submitted', resourceType: 'exam_session', resourceId: session.id,
    });

    const result = await autoGradeSession(session.id, db);

    await writeAuditLog({
      db, examinationId: id, actorId: user.sub,
      action: 'session_graded', resourceType: 'exam_session', resourceId: session.id,
    });

    return ok({ sessionId: session.id, score: result.score, percentage: result.percentage, passed: result.passed, autoSubmitted: autoSubmit });
  } catch (error) {
    return err(error);
  }
}
