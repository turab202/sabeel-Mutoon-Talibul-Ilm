import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog, nextQuestionOrder } from '@/lib/exam-helpers';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const questions = await db
      .select()
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, id))
      .orderBy(schema.examQuestions.orderIndex);

    // Admin response includes isCorrect — NEVER call this from student-facing code
    const result = await Promise.all(
      questions.map(async (q) => {
        const options = await db
          .select()
          .from(schema.examOptions)
          .where(eq(schema.examOptions.questionId, q.id))
          .orderBy(schema.examOptions.orderIndex);
        return { ...q, options };
      }),
    );

    return ok(result);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
    if (!paper) throw new ApiError(404, 'Exam paper not found');

    const body = await request.json();
    const { questionText, arabicText, marks, explanation, imageUrl, options } = body ?? {};

    if (!questionText) throw new ApiError(400, 'questionText is required');
    if (!Array.isArray(options) || options.length < 2) throw new ApiError(400, 'At least 2 options required');
    const correct = options.filter((o: { isCorrect?: boolean }) => o.isCorrect);
    if (correct.length !== 1) throw new ApiError(400, 'Exactly one correct option required');

    const orderIndex = await nextQuestionOrder(id, db);

    const [question] = await db
      .insert(schema.examQuestions)
      .values({
        paperId: id,
        orderIndex,
        questionText,
        arabicText: arabicText ?? null,
        marks: marks !== undefined ? String(marks) : '1',
        explanation: explanation ?? null,
        imageUrl: imageUrl ?? null,
      })
      .returning();

    const insertedOptions = await db
      .insert(schema.examOptions)
      .values(
        options.map((o: { optionText: string; arabicText?: string; isCorrect?: boolean }, i: number) => ({
          questionId: question.id,
          orderIndex: i + 1,
          optionText: o.optionText,
          arabicText: o.arabicText ?? null,
          isCorrect: o.isCorrect ?? false,
        })),
      )
      .returning();

    await writeAuditLog({ db, actorId: user.sub, action: 'question_added', resourceType: 'exam_question', resourceId: question.id });
    return ok({ ...question, options: insertedOptions }, 201);
  } catch (error) {
    return err(error);
  }
}
