import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
    if (!paper) throw new ApiError(404, 'Exam paper not found');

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
      .where(
        and(
          eq(schema.examSessions.paperId, id),
          inArray(schema.examSessions.status, ['submitted', 'timed_out', 'graded']),
        ),
      );

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
