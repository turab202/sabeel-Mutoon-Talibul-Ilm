import { and, eq, gte } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { computeEligibility } from '@/lib/exam-helpers';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [session] = await db
      .select()
      .from(schema.recitalSessions)
      .where(eq(schema.recitalSessions.id, id))
      .limit(1);
    if (!session) throw new ApiError(404, 'Session not found');

    if (!(await hasPermission(user.sub, 'conduct_recitals', session.batchId))) {
      throw new ApiError(403, 'Forbidden: conduct_recitals permission required');
    }

    const body = await request.json();
    const { participations } = body ?? {};
    if (!Array.isArray(participations)) throw new ApiError(400, 'participations array required');

    let recorded = 0;
    for (const p of participations) {
      const { studentId, participated, recitedFullMatn, oralExamMark, teacherNotes } = p as {
        studentId?: string;
        participated?: boolean;
        recitedFullMatn?: boolean;
        oralExamMark?: number | null;
        teacherNotes?: string;
      };
      if (!studentId) continue;

      const resolvedOralMark =
        participated && oralExamMark != null ? String(oralExamMark) : null;

      await db
        .insert(schema.recitalAttendance)
        .values({
          sessionId: id,
          studentId,
          participationStatus: participated ? 'participated' : 'absent',
          recitedFullMatn: participated ? (recitedFullMatn ?? false) : false,
          oralExamMark: resolvedOralMark,
          teacherNotes: teacherNotes ?? null,
        })
        .onConflictDoUpdate({
          target: [schema.recitalAttendance.sessionId, schema.recitalAttendance.studentId],
          set: {
            participationStatus: participated ? 'participated' : 'absent',
            recitedFullMatn: participated ? (recitedFullMatn ?? false) : false,
            oralExamMark: resolvedOralMark,
            teacherNotes: teacherNotes ?? null,
            updatedAt: new Date(),
          },
        });
      recorded++;
    }

    // Trigger eligibility recomputation for future exams in this batch
    const exams = await db
      .select()
      .from(schema.examinations)
      .where(
        and(
          eq(schema.examinations.batchId, session.batchId),
          gte(schema.examinations.scheduledDate, session.date),
        ),
      );

    for (const exam of exams) {
      await computeEligibility(exam.id, db);
    }

    return ok({ recorded });
  } catch (error) {
    return err(error);
  }
}
