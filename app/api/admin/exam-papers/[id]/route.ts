import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

async function fetchPaper(id: string) {
  const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
  if (!paper) throw new ApiError(404, 'Exam paper not found');
  return paper;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    return ok(await fetchPaper(id));
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    const paper = await fetchPaper(id);
    if (paper.status !== 'draft') throw new ApiError(400, 'Only draft papers can be edited');

    const body = await request.json();
    const {
      title, description, instructions, totalMarks, passingPercentage,
      durationMinutes, allowedAttempts, randomizeQuestions, randomizeOptions,
      showAnswersAfterRelease, examinationId,
    } = body ?? {};

    const [updated] = await db
      .update(schema.examPapers)
      .set({
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(instructions !== undefined && { instructions }),
        ...(totalMarks !== undefined && { totalMarks: String(totalMarks) }),
        ...(passingPercentage !== undefined && { passingPercentage: Number(passingPercentage) }),
        ...(durationMinutes !== undefined && { durationMinutes: Number(durationMinutes) }),
        ...(allowedAttempts !== undefined && { allowedAttempts: Number(allowedAttempts) }),
        ...(randomizeQuestions !== undefined && { randomizeQuestions }),
        ...(randomizeOptions !== undefined && { randomizeOptions }),
        ...(showAnswersAfterRelease !== undefined && { showAnswersAfterRelease }),
        ...(examinationId !== undefined && { examinationId }),
        updatedAt: new Date(),
      })
      .where(eq(schema.examPapers.id, id))
      .returning();

    await writeAuditLog({ db, actorId: user.sub, action: 'paper_updated', resourceType: 'exam_paper', resourceId: id });
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    const paper = await fetchPaper(id);
    if (paper.status !== 'draft') throw new ApiError(400, 'Only draft papers can be deleted');

    const [existingSession] = await db
      .select({ id: schema.examSessions.id })
      .from(schema.examSessions)
      .where(eq(schema.examSessions.paperId, id))
      .limit(1);
    if (existingSession) throw new ApiError(400, 'Cannot delete a paper with existing sessions');

    await db.delete(schema.examPapers).where(eq(schema.examPapers.id, id));
    await writeAuditLog({ db, actorId: user.sub, action: 'paper_deleted', resourceType: 'exam_paper', resourceId: id });
    return ok(null, 204);
  } catch (error) {
    return err(error);
  }
}
