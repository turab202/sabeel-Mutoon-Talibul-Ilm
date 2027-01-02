import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [row] = await db
      .select({
        id: schema.studentProfiles.id,
        batchId: schema.studentProfiles.batchId,
        recitalGroupId: schema.studentProfiles.recitalGroupId,
        timeZone: schema.studentProfiles.timeZone,
        enrolledAt: schema.studentProfiles.enrolledAt,
        status: schema.studentProfiles.status,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(eq(schema.studentProfiles.id, id))
      .limit(1);

    if (!row) throw new ApiError(404, 'Student not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { fullName, batchId, recitalGroupId, timeZone, status } = body ?? {};

    if (fullName !== undefined) {
      await db.update(schema.users).set({ fullName, updatedAt: new Date() }).where(eq(schema.users.id, id));
    }

    const profileUpdate: Record<string, unknown> = {};
    if (batchId !== undefined) profileUpdate.batchId = batchId;
    if (recitalGroupId !== undefined) profileUpdate.recitalGroupId = recitalGroupId;
    if (timeZone !== undefined) profileUpdate.timeZone = timeZone;
    if (status !== undefined) profileUpdate.status = status;

    if (Object.keys(profileUpdate).length > 0) {
      await db.update(schema.studentProfiles).set(profileUpdate).where(eq(schema.studentProfiles.id, id));
    }

    // Fix 5: If batchId changed, revoke all refresh tokens so the next login
    // issues a new access token with the correct batchId claim.
    if (batchId !== undefined) {
      await db.delete(schema.refreshTokens).where(eq(schema.refreshTokens.userId, id));
    }

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'update',
      resourceType: 'student',
      resourceId: id,
      payload: { fullName, batchId, recitalGroupId, timeZone, status },
    });

    return ok({ updated: true });
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [student] = await db
      .select({ id: schema.studentProfiles.id, fullName: schema.users.fullName })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(eq(schema.studentProfiles.id, id))
      .limit(1);

    if (!student) throw new ApiError(404, 'Student not found');

    // Delete all child records referencing studentProfiles.id in dependency order.
    // (studentProfiles.id has no onDelete cascade from most child tables, so we
    //  must remove them manually before the profile row can be deleted.)

    // exam_answers cascade from exam_sessions — delete sessions first (answers auto-cascade)
    await db.delete(schema.examSessions).where(eq(schema.examSessions.studentId, id));
    // examination_submissions
    await db.delete(schema.examinationSubmissions).where(eq(schema.examinationSubmissions.studentId, id));
    // exam_eligibility
    await db.delete(schema.examEligibility).where(eq(schema.examEligibility.studentId, id));
    // recital_attendance
    await db.delete(schema.recitalAttendance).where(eq(schema.recitalAttendance.studentId, id));
    // audio_submissions
    await db.delete(schema.audioSubmissions).where(eq(schema.audioSubmissions.studentId, id));
    // student_result_records
    await db.delete(schema.studentResultRecords).where(eq(schema.studentResultRecords.studentId, id));
    // weekly_result_records
    await db.delete(schema.weeklyResultRecords).where(eq(schema.weeklyResultRecords.studentId, id));
    // issued_certificates
    await db.delete(schema.issuedCertificates).where(eq(schema.issuedCertificates.studentId, id));
    // student_lesson_completions (cascade set on this one but be explicit)
    await db.delete(schema.studentLessonCompletions).where(eq(schema.studentLessonCompletions.studentId, id));

    // Now safe to delete the profile — deleting the user will cascade to:
    // refresh_tokens, account_activation_tokens, user_permissions, notifications
    await db.delete(schema.studentProfiles).where(eq(schema.studentProfiles.id, id));
    await db.delete(schema.users).where(eq(schema.users.id, id));

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'delete',
      resourceType: 'student',
      resourceId: id,
      payload: { fullName: student.fullName },
    });

    return ok({ deleted: true });
  } catch (error) {
    return err(error);
  }
}
