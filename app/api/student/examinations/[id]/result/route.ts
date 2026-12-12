import { and, asc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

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
          inArray(schema.examSessions.status, ['submitted', 'graded']),
        ),
      )
      .limit(1);
    if (!session) throw new ApiError(404, 'No completed session found');

    const [exam] = await db.select().from(schema.examinations).where(eq(schema.examinations.id, id)).limit(1);
    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, session.paperId)).limit(1);

    const isReleased = exam?.availabilityStatus === 'completed' && paper?.showAnswersAfterRelease === true;

    const summary = {
      sessionId: session.id,
      score: session.score,
      percentage: session.percentage,
      passed: session.passed,
      submittedAt: session.submittedAt,
    };

    if (!isReleased) return ok(summary);

    // Exam completed and answers released — return questions with answers and correct options
    const questions = await db
      .select()
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, session.paperId))
      .orderBy(asc(schema.examQuestions.orderIndex));

    const answers = await db
      .select()
      .from(schema.examAnswers)
      .where(eq(schema.examAnswers.sessionId, session.id));

    const questionsWithDetail = await Promise.all(
      questions.map(async (q) => {
        const options = await db
          .select({
            id: schema.examOptions.id,
            questionId: schema.examOptions.questionId,
            orderIndex: schema.examOptions.orderIndex,
            optionText: schema.examOptions.optionText,
            arabicText: schema.examOptions.arabicText,
            isCorrect: schema.examOptions.isCorrect,
            createdAt: schema.examOptions.createdAt,
          })
          .from(schema.examOptions)
          .where(eq(schema.examOptions.questionId, q.id))
          .orderBy(asc(schema.examOptions.orderIndex));
        const studentAnswer = answers.find((a) => a.questionId === q.id);
        return { ...q, options, selectedOptionId: studentAnswer?.selectedOptionId ?? null };
      }),
    );

    return ok({ ...summary, questions: questionsWithDetail });
  } catch (error) {
    return err(error);
  }
}
