import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const exams = await db
      .select()
      .from(schema.examinations)
      .where(
        inArray(schema.examinations.availabilityStatus, ['open', 'upcoming', 'completed']),
      );

    const batchExams = exams.filter((e) => e.batchId === user.batchId);

    const result = await Promise.all(
      batchExams.map(async (exam) => {
        // Eligibility
        const [elig] = await db
          .select({
            isEligible: schema.examEligibility.isEligible,
            eligibilitySource: schema.examEligibility.eligibilitySource,
            exceptionReason: schema.examEligibility.exceptionReason,
          })
          .from(schema.examEligibility)
          .where(
            and(
              eq(schema.examEligibility.examinationId, exam.id),
              eq(schema.examEligibility.studentId, user.sub),
            ),
          )
          .limit(1);

        // Linked published paper (safe fields only — no questions/options/isCorrect)
        let paper: { id: string; durationMinutes: number } | null = null;
        if (exam.type === 'written' && exam.availabilityStatus === 'open') {
          const [p] = await db
            .select({ id: schema.examPapers.id, durationMinutes: schema.examPapers.durationMinutes })
            .from(schema.examPapers)
            .where(
              and(
                eq(schema.examPapers.examinationId, exam.id),
                eq(schema.examPapers.status, 'published'),
              ),
            )
            .limit(1);
          paper = p ?? null;
        }

        // Student's session status
        const [session] = await db
          .select({
            status: schema.examSessions.status,
            score: schema.examSessions.score,
            percentage: schema.examSessions.percentage,
            passed: schema.examSessions.passed,
          })
          .from(schema.examSessions)
          .where(
            and(
              eq(schema.examSessions.examinationId, exam.id),
              eq(schema.examSessions.studentId, user.sub),
            ),
          )
          .limit(1);

        return {
          ...exam,
          eligibility: elig ?? null,
          paper,
          session: session ?? null,
        };
      }),
    );

    return ok(result);
  } catch (error) {
    return err(error);
  }
}
