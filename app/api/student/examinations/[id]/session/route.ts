import { and, asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isSessionExpired, seededShuffle } from '@/lib/exam-helpers';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
      await db.update(schema.examSessions).set({ status: 'timed_out', updatedAt: new Date() }).where(eq(schema.examSessions.id, session.id));
      throw new ApiError(403, 'Examination time has expired');
    }

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, session.paperId)).limit(1);
    if (!paper) throw new ApiError(500, 'Paper not found');

    const rawQuestions = await db
      .select()
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, session.paperId))
      .orderBy(asc(schema.examQuestions.orderIndex));

    const orderedQuestions = paper.randomizeQuestions ? seededShuffle(rawQuestions, session.id) : rawQuestions;

    // Options fetched WITHOUT is_correct — explicit column list at SQL SELECT level
    const questions = await Promise.all(
      orderedQuestions.map(async (q) => {
        const options = await db
          .select({
            id: schema.examOptions.id,
            questionId: schema.examOptions.questionId,
            orderIndex: schema.examOptions.orderIndex,
            optionText: schema.examOptions.optionText,
            arabicText: schema.examOptions.arabicText,
            createdAt: schema.examOptions.createdAt,
            // is_correct intentionally omitted — NEVER add it here
          })
          .from(schema.examOptions)
          .where(eq(schema.examOptions.questionId, q.id))
          .orderBy(asc(schema.examOptions.orderIndex));
        const orderedOptions = paper.randomizeOptions ? seededShuffle(options, session.id + q.id) : options;
        return { ...q, options: orderedOptions };
      }),
    );

    const answers = await db
      .select({
        questionId: schema.examAnswers.questionId,
        selectedOptionId: schema.examAnswers.selectedOptionId,
      })
      .from(schema.examAnswers)
      .where(eq(schema.examAnswers.sessionId, session.id));

    return ok({
      session: { id: session.id, expiresAt: session.expiresAt, status: session.status },
      questions,
      answers,
    });
  } catch (error) {
    return err(error);
  }
}
