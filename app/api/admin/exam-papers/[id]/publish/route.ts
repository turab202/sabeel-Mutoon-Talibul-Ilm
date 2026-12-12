import { eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog, computeEligibility } from '@/lib/exam-helpers';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
    if (!paper) throw new ApiError(404, 'Exam paper not found');
    if (paper.status !== 'draft') throw new ApiError(400, 'Paper is not in draft status');
    if (!paper.examinationId) throw new ApiError(400, 'Paper must be linked to an examination before publishing');

    const [countRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, id));
    if (!countRow || countRow.count < 1) throw new ApiError(400, 'Paper must have at least one question');

    const questions = await db
      .select({ id: schema.examQuestions.id })
      .from(schema.examQuestions)
      .where(eq(schema.examQuestions.paperId, id));

    for (const q of questions) {
      const options = await db
        .select({ id: schema.examOptions.id, isCorrect: schema.examOptions.isCorrect })
        .from(schema.examOptions)
        .where(eq(schema.examOptions.questionId, q.id));
      if (options.length < 2) throw new ApiError(400, `Question ${q.id} must have at least 2 options`);
      if (options.filter((o) => o.isCorrect).length !== 1) {
        throw new ApiError(400, `Question ${q.id} must have exactly 1 correct option`);
      }
    }

    const now = new Date();
    const [updated] = await db
      .update(schema.examPapers)
      .set({ status: 'published', publishedAt: now, updatedAt: now })
      .where(eq(schema.examPapers.id, id))
      .returning();

    await computeEligibility(paper.examinationId, db);
    await writeAuditLog({
      db,
      examinationId: paper.examinationId,
      actorId: user.sub,
      action: 'paper_published',
      resourceType: 'exam_paper',
      resourceId: id,
    });

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
