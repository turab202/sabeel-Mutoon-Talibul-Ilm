import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
    if (!paper) throw new ApiError(404, 'Exam paper not found');
    if (!paper.examinationId) throw new ApiError(400, 'Paper is not linked to an examination');

    const rows = await db
      .select({
        id: schema.examEligibility.id,
        examinationId: schema.examEligibility.examinationId,
        studentId: schema.examEligibility.studentId,
        isEligible: schema.examEligibility.isEligible,
        eligibilitySource: schema.examEligibility.eligibilitySource,
        recitalSessionId: schema.examEligibility.recitalSessionId,
        exceptionReason: schema.examEligibility.exceptionReason,
        grantedBy: schema.examEligibility.grantedBy,
        createdAt: schema.examEligibility.createdAt,
        updatedAt: schema.examEligibility.updatedAt,
        studentName: schema.users.fullName,
        studentEmail: schema.users.email,
      })
      .from(schema.examEligibility)
      .leftJoin(schema.users, eq(schema.examEligibility.studentId, schema.users.id))
      .where(eq(schema.examEligibility.examinationId, paper.examinationId));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [paper] = await db.select().from(schema.examPapers).where(eq(schema.examPapers.id, id)).limit(1);
    if (!paper) throw new ApiError(404, 'Exam paper not found');
    if (!paper.examinationId) throw new ApiError(400, 'Paper is not linked to an examination');

    const body = await request.json();
    const { studentId, exceptionReason } = body ?? {};
    if (!studentId) throw new ApiError(400, 'studentId is required');
    if (!exceptionReason) throw new ApiError(400, 'exceptionReason is required');

    const [row] = await db
      .insert(schema.examEligibility)
      .values({
        examinationId: paper.examinationId,
        studentId,
        isEligible: true,
        eligibilitySource: 'admin_exception',
        exceptionReason,
        grantedBy: user.sub,
      })
      .onConflictDoUpdate({
        target: [schema.examEligibility.examinationId, schema.examEligibility.studentId],
        set: {
          isEligible: true,
          eligibilitySource: 'admin_exception',
          exceptionReason,
          grantedBy: user.sub,
          updatedAt: new Date(),
        },
      })
      .returning();

    await writeAuditLog({
      db,
      examinationId: paper.examinationId,
      actorId: user.sub,
      action: 'eligibility_exception_granted',
      resourceType: 'exam_eligibility',
      resourceId: row.id,
      payload: { studentId, exceptionReason },
    });

    return ok(row);
  } catch (error) {
    return err(error);
  }
}
