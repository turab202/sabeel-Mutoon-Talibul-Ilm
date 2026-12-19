import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

/**
 * POST /api/teacher/examinations/:id/grade
 *
 * Records an oral exam grade for a student. Called by the teacher
 * after conducting the oral examination over Zoom.
 *
 * Body: { studentId: string, scoreLabel: string, teacherFeedback: string }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');

    const { id: examId } = await params;
    const body = await request.json();
    const { studentId, scoreLabel, teacherFeedback } = body ?? {};

    if (!studentId || typeof studentId !== 'string') throw new ApiError(400, 'studentId is required');
    if (!scoreLabel || typeof scoreLabel !== 'string') throw new ApiError(400, 'scoreLabel is required');
    if (!teacherFeedback || typeof teacherFeedback !== 'string') throw new ApiError(400, 'teacherFeedback is required');

    // Verify exam belongs to one of this teacher's batches
    const [exam] = await db
      .select({ id: schema.examinations.id, batchId: schema.examinations.batchId })
      .from(schema.examinations)
      .where(eq(schema.examinations.id, examId))
      .limit(1);

    if (!exam) throw new ApiError(404, 'Examination not found');
    if (!(user.teacherBatchIds ?? []).includes(exam.batchId)) {
      throw new ApiError(403, 'This examination is not in your assigned batches');
    }

    const now = new Date();

    // Upsert examination_submissions row for this student
    const existing = await db
      .select({ id: schema.examinationSubmissions.id })
      .from(schema.examinationSubmissions)
      .where(
        and(
          eq(schema.examinationSubmissions.examinationId, examId),
          eq(schema.examinationSubmissions.studentId, studentId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(schema.examinationSubmissions)
        .set({
          submissionStatus: 'graded',
          scoreLabel: scoreLabel.trim(),
          teacherFeedback: teacherFeedback.trim(),
          gradedAt: now,
          gradedBy: user.sub,
        })
        .where(eq(schema.examinationSubmissions.id, existing[0].id));
    } else {
      await db.insert(schema.examinationSubmissions).values({
        examinationId: examId,
        studentId,
        submissionStatus: 'graded',
        scoreLabel: scoreLabel.trim(),
        teacherFeedback: teacherFeedback.trim(),
        gradedAt: now,
        gradedBy: user.sub,
      });
    }

    return ok({ message: 'Grade recorded successfully' });
  } catch (error) {
    return err(error);
  }
}
