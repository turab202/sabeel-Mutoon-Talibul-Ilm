import { eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

function rate(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'view_all_results'))) throw new ApiError(403, 'Forbidden');

    const [studentCount] = await db
      .select({ n: sql<number>`count(*)::int` }).from(schema.studentProfiles);
    const [teacherCount] = await db
      .select({ n: sql<number>`count(*)::int` }).from(schema.teacherProfiles);
    const batchRows = await db
      .select({ id: schema.batches.id, code: schema.batches.code }).from(schema.batches);

    const submissionGroups = await db
      .select({
        batchId: schema.audioSubmissions.batchId,
        submitted: sql<number>`count(*) filter (where ${schema.audioSubmissions.status} = 'submitted')::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(schema.audioSubmissions)
      .groupBy(schema.audioSubmissions.batchId);

    const recitalGroups = await db
      .select({
        batchId: schema.recitalSessions.batchId,
        participated: sql<number>`count(*) filter (where ${schema.recitalAttendance.participationStatus} = 'participated')::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(schema.recitalAttendance)
      .innerJoin(schema.recitalSessions, eq(schema.recitalAttendance.sessionId, schema.recitalSessions.id))
      .groupBy(schema.recitalSessions.batchId);

    const examGroups = await db
      .select({
        examinationId: schema.examSessions.examinationId,
        title: schema.examinations.title,
        passed: sql<number>`count(*) filter (where ${schema.examSessions.passed} = true)::int`,
        graded: sql<number>`count(*) filter (where ${schema.examSessions.status} = 'graded')::int`,
      })
      .from(schema.examSessions)
      .innerJoin(schema.examinations, eq(schema.examSessions.examinationId, schema.examinations.id))
      .groupBy(schema.examSessions.examinationId, schema.examinations.title);

    const codeById = new Map(batchRows.map((b) => [b.id, b.code]));

    return ok({
      totalStudents: studentCount?.n ?? 0,
      totalTeachers: teacherCount?.n ?? 0,
      totalBatches: batchRows.length,
      submissionRates: submissionGroups.map((g) => ({
        batchId: g.batchId,
        batchCode: codeById.get(g.batchId) ?? '',
        rate: rate(g.submitted, g.total),
      })),
      recitalParticipationRates: recitalGroups.map((g) => ({
        batchId: g.batchId,
        batchCode: codeById.get(g.batchId) ?? '',
        rate: rate(g.participated, g.total),
      })),
      examPassRates: examGroups.map((g) => ({
        examinationId: g.examinationId,
        title: g.title,
        passRate: rate(g.passed, g.graded),
      })),
    });
  } catch (error) {
    return err(error);
  }
}
