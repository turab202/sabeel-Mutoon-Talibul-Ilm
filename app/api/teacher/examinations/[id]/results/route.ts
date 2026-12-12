import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const { id } = await params;
    const batchIds = user.teacherBatchIds ?? [];

    const [exam] = await db.select().from(schema.examinations).where(eq(schema.examinations.id, id)).limit(1);
    if (!exam) throw new ApiError(404, 'Examination not found');
    if (!batchIds.includes(exam.batchId)) throw new ApiError(403, 'Examination is not in your batches');

    const rows = await db
      .select({
        sessionId: schema.examSessions.id,
        studentId: schema.examSessions.studentId,
        attemptNumber: schema.examSessions.attemptNumber,
        status: schema.examSessions.status,
        startedAt: schema.examSessions.startedAt,
        submittedAt: schema.examSessions.submittedAt,
        autoSubmitted: schema.examSessions.autoSubmitted,
        score: schema.examSessions.score,
        percentage: schema.examSessions.percentage,
        passed: schema.examSessions.passed,
        gradedAt: schema.examSessions.gradedAt,
        studentName: schema.users.fullName,
        studentEmail: schema.users.email,
      })
      .from(schema.examSessions)
      .leftJoin(schema.users, eq(schema.examSessions.studentId, schema.users.id))
      .where(eq(schema.examSessions.examinationId, id));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
