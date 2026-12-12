import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const papers = await db
      .select()
      .from(schema.examPapers)
      .orderBy(desc(schema.examPapers.createdAt));

    return ok(papers);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const body = await request.json();
    const {
      title,
      description,
      instructions,
      totalMarks,
      passingPercentage,
      durationMinutes,
      allowedAttempts,
      randomizeQuestions,
      randomizeOptions,
      showAnswersAfterRelease,
      examinationId,
    } = body ?? {};

    if (!title || typeof title !== 'string') throw new ApiError(400, 'title is required');
    if (totalMarks === undefined) throw new ApiError(400, 'totalMarks is required');
    if (passingPercentage === undefined) throw new ApiError(400, 'passingPercentage is required');
    if (durationMinutes === undefined) throw new ApiError(400, 'durationMinutes is required');

    const [paper] = await db
      .insert(schema.examPapers)
      .values({
        title,
        description: description ?? null,
        instructions: instructions ?? null,
        totalMarks: String(totalMarks),
        passingPercentage: Number(passingPercentage),
        durationMinutes: Number(durationMinutes),
        allowedAttempts: allowedAttempts !== undefined ? Number(allowedAttempts) : 1,
        randomizeQuestions: randomizeQuestions ?? false,
        randomizeOptions: randomizeOptions ?? false,
        showAnswersAfterRelease: showAnswersAfterRelease ?? true,
        examinationId: examinationId ?? null,
        status: 'draft',
        createdBy: user.sub,
      })
      .returning();

    await writeAuditLog({
      db,
      examinationId: examinationId ?? undefined,
      actorId: user.sub,
      action: 'paper_created',
      resourceType: 'exam_paper',
      resourceId: paper.id,
    });

    return ok(paper, 201);
  } catch (error) {
    return err(error);
  }
}
