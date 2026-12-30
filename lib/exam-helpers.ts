/**
 * Shared helper functions for the Smart Examination System API routes.
 * Kept in lib/ so each route file stays under 150 lines.
 */
import { and, eq, inArray, lte, max, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

type Db = typeof db;

// ─── Audit log ────────────────────────────────────────────────────────────────

export async function writeAuditLog(params: {
  db: Db;
  examinationId?: string;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  payload?: object;
  ipAddress?: string;
}): Promise<void> {
  await params.db.insert(schema.examAuditLogs).values({
    examinationId: params.examinationId ?? null,
    actorId: params.actorId,
    action: params.action,
    resourceType: params.resourceType,
    resourceId: params.resourceId ?? null,
    payload: params.payload ?? null,
    ipAddress: params.ipAddress ?? null,
  });
}

// ─── Session helpers ──────────────────────────────────────────────────────────

export function isSessionExpired(session: { expiresAt: Date | null }): boolean {
  if (!session.expiresAt) return false;
  return session.expiresAt < new Date();
}

export async function getStudentSession(
  examinationId: string,
  studentId: string,
  d: Db,
) {
  const [session] = await d
    .select()
    .from(schema.examSessions)
    .where(
      and(
        eq(schema.examSessions.examinationId, examinationId),
        eq(schema.examSessions.studentId, studentId),
        inArray(schema.examSessions.status, ['not_started', 'in_progress']),
      ),
    )
    .limit(1);
  return session ?? null;
}

// ─── Auto-grader ─────────────────────────────────────────────────────────────

export async function autoGradeSession(
  sessionId: string,
  d: Db,
): Promise<{ score: number; percentage: number; passed: boolean }> {
  const [session] = await d
    .select()
    .from(schema.examSessions)
    .where(eq(schema.examSessions.id, sessionId))
    .limit(1);
  if (!session) throw new Error('Session not found: ' + sessionId);

  const [paper] = await d
    .select()
    .from(schema.examPapers)
    .where(eq(schema.examPapers.id, session.paperId))
    .limit(1);
  if (!paper) throw new Error('Paper not found: ' + session.paperId);

  // Fetch all answers for session, joined with the option's isCorrect and question marks
  const answers = await d
    .select({
      questionId: schema.examAnswers.questionId,
      selectedOptionId: schema.examAnswers.selectedOptionId,
      isCorrect: schema.examOptions.isCorrect,
      marks: schema.examQuestions.marks,
    })
    .from(schema.examAnswers)
    .leftJoin(schema.examOptions, eq(schema.examAnswers.selectedOptionId, schema.examOptions.id))
    .leftJoin(schema.examQuestions, eq(schema.examAnswers.questionId, schema.examQuestions.id))
    .where(eq(schema.examAnswers.sessionId, sessionId));

  let scored = 0;
  for (const a of answers) {
    if (a.isCorrect && a.marks) {
      scored += parseFloat(a.marks);
    }
  }

  const total = parseFloat(paper.totalMarks);
  const percentage = total > 0 ? (scored / total) * 100 : 0;
  const passed = percentage >= paper.passingPercentage;

  await d
    .update(schema.examSessions)
    .set({
      score: scored.toFixed(2),
      percentage: percentage.toFixed(2),
      passed,
      status: 'graded',
      gradedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.examSessions.id, sessionId));

  return { score: scored, percentage, passed };
}

// ─── Eligibility computation ──────────────────────────────────────────────────

export async function computeEligibility(
  examinationId: string,
  d: Db,
): Promise<void> {
  const [exam] = await d
    .select()
    .from(schema.examinations)
    .where(eq(schema.examinations.id, examinationId))
    .limit(1);
  if (!exam) return;

  // Find the most recent recital session before the exam date for this batch
  const [latestSession] = await d
    .select({ id: schema.recitalSessions.id, date: schema.recitalSessions.date })
    .from(schema.recitalSessions)
    .where(
      and(
        eq(schema.recitalSessions.batchId, exam.batchId),
        lte(schema.recitalSessions.date, exam.scheduledDate),
      ),
    )
    .orderBy(sql`${schema.recitalSessions.date} DESC`)
    .limit(1);

  if (!latestSession) return;

  // Students who recited the complete Matn in that session.
  // recited_full_matn=true is the trigger for BOTH written and oral exam eligibility.
  // Simply participating (attended) is NOT sufficient — the student must have
  // recited the full current Matn in the last session before the exam.
  const attended = await d
    .select({ studentId: schema.recitalAttendance.studentId })
    .from(schema.recitalAttendance)
    .where(
      and(
        eq(schema.recitalAttendance.sessionId, latestSession.id),
        eq(schema.recitalAttendance.participationStatus, 'participated'),
        eq(schema.recitalAttendance.recitedFullMatn, true),
      ),
    );

  for (const { studentId } of attended) {
    await d
      .insert(schema.examEligibility)
      .values({
        examinationId,
        studentId,
        isEligible: true,
        eligibilitySource: 'recital_attendance',
        recitalSessionId: latestSession.id,
      })
      .onConflictDoUpdate({
        target: [schema.examEligibility.examinationId, schema.examEligibility.studentId],
        set: {
          isEligible: true,
          eligibilitySource: 'recital_attendance',
          recitalSessionId: latestSession.id,
          updatedAt: new Date(),
        },
      });
  }
}

// ─── Question ordering ────────────────────────────────────────────────────────

/** Deterministic Fisher-Yates shuffle seeded by a string (session ID). */
export function seededShuffle<T>(arr: T[], seed: string): T[] {
  const copy = [...arr];
  // Simple numeric seed from first 8 hex chars of the seed string
  let s = parseInt(seed.replace(/-/g, '').slice(0, 8), 16);
  for (let i = copy.length - 1; i > 0; i--) {
    s = ((s * 1664525) + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Get the next orderIndex for a new question in a paper. */
export async function nextQuestionOrder(paperId: string, d: Db): Promise<number> {
  const [row] = await d
    .select({ maxOrder: max(schema.examQuestions.orderIndex) })
    .from(schema.examQuestions)
    .where(eq(schema.examQuestions.paperId, paperId));
  return (row?.maxOrder ?? 0) + 1;
}
