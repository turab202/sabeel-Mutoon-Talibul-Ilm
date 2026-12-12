import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isSessionExpired } from '@/lib/exam-helpers';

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

    if (isSessionExpired(session)) {
      await db.update(schema.examSessions)
        .set({ status: 'timed_out', updatedAt: new Date() })
        .where(eq(schema.examSessions.id, session.id));
      throw new ApiError(403, 'Examination time has expired');
    }

    const body = await request.json();
    const { questionId, selectedOptionId } = body ?? {};
    if (!questionId) throw new ApiError(400, 'questionId is required');

    // Validate questionId belongs to this paper
    const [question] = await db
      .select({ id: schema.examQuestions.id })
      .from(schema.examQuestions)
      .where(and(eq(schema.examQuestions.id, questionId), eq(schema.examQuestions.paperId, session.paperId)))
      .limit(1);
    if (!question) throw new ApiError(400, 'Question does not belong to this exam');

    // Validate selectedOptionId belongs to this question (if provided)
    if (selectedOptionId !== null && selectedOptionId !== undefined) {
      const [option] = await db
        .select({ id: schema.examOptions.id })
        .from(schema.examOptions)
        .where(and(eq(schema.examOptions.id, selectedOptionId), eq(schema.examOptions.questionId, questionId)))
        .limit(1);
      if (!option) throw new ApiError(400, 'Option does not belong to this question');
    }

    const now = new Date();
    await db
      .insert(schema.examAnswers)
      .values({
        sessionId: session.id,
        questionId,
        selectedOptionId: selectedOptionId ?? null,
        answeredAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [schema.examAnswers.sessionId, schema.examAnswers.questionId],
        set: { selectedOptionId: selectedOptionId ?? null, updatedAt: now },
      });

    return ok({ saved: true, questionId, selectedOptionId: selectedOptionId ?? null });
  } catch (error) {
    return err(error);
  }
}
