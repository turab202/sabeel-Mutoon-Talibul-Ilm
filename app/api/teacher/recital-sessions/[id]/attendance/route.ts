import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

/**
 * POST /api/teacher/recital-sessions/:id/attendance
 *
 * Body: {
 *   participations: Array<{
 *     studentId: string;
 *     participated: boolean;
 *     recitedFullMatn?: boolean;   // true = student recited the complete current Matn
 *     oralExamMark?: number | null; // only filled during an oral-exam session
 *     teacherNotes?: string;
 *   }>
 * }
 *
 * recitedFullMatn=true is required for both written AND oral exam eligibility.
 * oralExamMark is only recorded when the session serves as the oral examination.
 * Teachers may only update sessions belonging to their assigned batches.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    const { id } = await params;

    const [session] = await db
      .select()
      .from(schema.recitalSessions)
      .where(eq(schema.recitalSessions.id, id))
      .limit(1);

    if (!session) throw new ApiError(404, 'Session not found');
    if (!ids.includes(session.batchId)) throw new ApiError(403, 'Session not in your batches');

    const body = await request.json();
    const { participations } = body ?? {};
    if (!Array.isArray(participations)) {
      throw new ApiError(400, 'participations array required');
    }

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

      // oralExamMark only valid when student actually participated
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

    return ok({ recorded });
  } catch (error) {
    return err(error);
  }
}
