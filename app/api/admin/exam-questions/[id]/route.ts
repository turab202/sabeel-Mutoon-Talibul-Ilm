import { asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [question] = await db.select().from(schema.examQuestions).where(eq(schema.examQuestions.id, id)).limit(1);
    if (!question) throw new ApiError(404, 'Question not found');

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, question.paperId)).limit(1);
    if (!paper || paper.status !== 'draft') throw new ApiError(400, 'Can only edit questions on a draft paper');

    const body = await request.json();
    const { questionText, arabicText, marks, explanation, imageUrl, orderIndex, options } = body ?? {};

    const [updated] = await db
      .update(schema.examQuestions)
      .set({
        ...(questionText !== undefined && { questionText }),
        ...(arabicText !== undefined && { arabicText }),
        ...(marks !== undefined && { marks: String(marks) }),
        ...(explanation !== undefined && { explanation }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(orderIndex !== undefined && { orderIndex }),
        updatedAt: new Date(),
      })
      .where(eq(schema.examQuestions.id, id))
      .returning();

    if (Array.isArray(options)) {
      if (options.length < 2) throw new ApiError(400, 'At least 2 options required');
      const correct = options.filter((o: { isCorrect?: boolean }) => o.isCorrect);
      if (correct.length !== 1) throw new ApiError(400, 'Exactly one correct option required');
      await db.delete(schema.examOptions).where(eq(schema.examOptions.questionId, id));
      await db.insert(schema.examOptions).values(
        options.map((o: { optionText: string; arabicText?: string; isCorrect?: boolean }, i: number) => ({
          questionId: id,
          orderIndex: i + 1,
          optionText: o.optionText,
          arabicText: o.arabicText ?? null,
          isCorrect: o.isCorrect ?? false,
        })),
      );
    }

    const finalOptions = await db
      .select()
      .from(schema.examOptions)
      .where(eq(schema.examOptions.questionId, id))
      .orderBy(asc(schema.examOptions.orderIndex));

    await writeAuditLog({ db, actorId: user.sub, action: 'question_updated', resourceType: 'exam_question', resourceId: id });
    return ok({ ...updated, options: finalOptions });
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [question] = await db.select().from(schema.examQuestions).where(eq(schema.examQuestions.id, id)).limit(1);
    if (!question) throw new ApiError(404, 'Question not found');

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, question.paperId)).limit(1);
    if (!paper || paper.status !== 'draft') throw new ApiError(400, 'Can only delete questions on a draft paper');

    await db.delete(schema.examQuestions).where(eq(schema.examQuestions.id, id));

    const remaining = await db
      .select({ id: schema.examQuestions.id })
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, question.paperId))
      .orderBy(asc(schema.examQuestions.orderIndex));
    for (let i = 0; i < remaining.length; i++) {
      await db.update(schema.examQuestions).set({ orderIndex: i + 1 }).where(eq(schema.examQuestions.id, remaining[i].id));
    }

    await writeAuditLog({ db, actorId: user.sub, action: 'question_deleted', resourceType: 'exam_question', resourceId: id });
    return ok(null, 204);
  } catch (error) {
    return err(error);
  }
}
