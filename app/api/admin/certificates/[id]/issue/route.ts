import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';
import { randomBytes } from 'node:crypto';

function generateCertNumber(): string {
  const year = new Date().getFullYear();
  const rand = randomBytes(6).toString('hex').toUpperCase();
  return `SN-${year}-${rand}`;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const body = await request.json();
    const { studentIds, issueDate, publish } = body ?? {};

    if (!Array.isArray(studentIds) || studentIds.length === 0)
      throw new ApiError(400, 'studentIds must be a non-empty array');
    if (!issueDate) throw new ApiError(400, 'issueDate is required');

    const [template] = await db
      .select()
      .from(schema.certificateTemplates)
      .where(eq(schema.certificateTemplates.id, id))
      .limit(1);

    if (!template) throw new ApiError(404, 'Template not found');
    if (template.status !== 'published') throw new ApiError(400, 'Template must be published before issuing certificates');

    // Prevent duplicates — find already-issued (non-revoked) certs for this template+students
    const existing = await db
      .select({ studentId: schema.issuedCertificates.studentId })
      .from(schema.issuedCertificates)
      .where(
        and(
          eq(schema.issuedCertificates.templateId, id),
          inArray(schema.issuedCertificates.studentId, studentIds),
          inArray(schema.issuedCertificates.status, ['issued', 'published']),
        ),
      );
    const alreadyIssued = new Set(existing.map((e) => e.studentId));
    const toIssue = studentIds.filter((sid: string) => !alreadyIssued.has(sid));

    if (toIssue.length === 0)
      return ok({ issued: 0, skipped: studentIds.length, message: 'All selected students already have a certificate for this template.' });

    // Fetch student + batch info for snapshots
    const students = await db
      .select({
        id: schema.studentProfiles.id,
        batchId: schema.studentProfiles.batchId,
        fullName: schema.users.fullName,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(inArray(schema.studentProfiles.id, toIssue));

    const batchIds = [...new Set(students.map((s) => s.batchId))];
    const batches = await db
      .select({ id: schema.batches.id, name: schema.batches.name, code: schema.batches.code })
      .from(schema.batches)
      .where(inArray(schema.batches.id, batchIds));
    const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));

    // Fetch completed mutoon per batch
    const completedMutoon = await db
      .select({
        batchId: schema.batchCompletedMutoon.batchId,
        title: schema.mutoonBooks.title,
      })
      .from(schema.batchCompletedMutoon)
      .innerJoin(schema.mutoonBooks, eq(schema.batchCompletedMutoon.mutoonId, schema.mutoonBooks.id))
      .where(inArray(schema.batchCompletedMutoon.batchId, batchIds));
    const mutoonByBatch = new Map<string, string[]>();
    for (const m of completedMutoon) {
      if (!mutoonByBatch.has(m.batchId)) mutoonByBatch.set(m.batchId, []);
      mutoonByBatch.get(m.batchId)!.push(m.title);
    }

    const now = new Date();
    const values = students.map((s) => {
      const batch = batchMap[s.batchId];
      return {
        certificateNumber: generateCertNumber(),
        templateId: id,
        studentId: s.id,
        batchId: s.batchId,
        status: publish ? 'published' : 'issued',
        issueDate,
        publishedAt: publish ? now : null,
        issuedBy: user.sub,
        studentNameSnapshot: s.fullName,
        batchNameSnapshot: batch?.name ?? '',
        programNameSnapshot: template.programName,
        completedMutoonSnapshot: mutoonByBatch.get(s.batchId) ?? [],
      } as const;
    });

    const issued = await db.insert(schema.issuedCertificates).values(values).returning();

    // Send notifications if publishing
    if (publish && issued.length > 0) {
      await db.insert(schema.notifications).values(
        issued.map((cert) => ({
          recipientUserId: cert.studentId,
          recipientRole: 'student',
          title: 'Your Certificate is Ready',
          message: `Your certificate for ${template.programName} has been issued. View it in My Certificates.`,
          href: '/student/certificates',
        })),
      );
    }

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificates_issued',
      resourceType: 'issued_certificate',
      payload: { templateId: id, count: issued.length, publish: !!publish },
    });

    return ok({ issued: issued.length, skipped: alreadyIssued.size, certificates: issued }, 201);
  } catch (error) {
    return err(error);
  }
}
