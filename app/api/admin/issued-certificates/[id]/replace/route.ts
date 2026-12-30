import { eq, sql } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const body = await request.json();
    const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
    const issueDate = typeof body?.issueDate === 'string' ? body.issueDate : '';
    const publish = body?.publish === true;

    if (!reason) throw new ApiError(400, 'A replacement reason is required');
    if (!issueDate) throw new ApiError(400, 'issueDate is required');

    const [original] = await db
      .select()
      .from(schema.issuedCertificates)
      .where(eq(schema.issuedCertificates.id, id))
      .limit(1);

    if (!original) throw new ApiError(404, 'Certificate not found');
    if (original.status === 'replaced') throw new ApiError(400, 'Certificate has already been replaced');

    const now = new Date();
    const replacementNumber = `SN-${now.getFullYear()}-${randomBytes(6).toString('hex').toUpperCase()}`;
    const [replacement] = await db
      .insert(schema.issuedCertificates)
      .values({
        certificateNumber: replacementNumber,
        templateId: original.templateId,
        studentId: original.studentId,
        batchId: original.batchId,
        status: publish ? 'published' : 'issued',
        issueDate,
        publishedAt: publish ? now : null,
        issuedBy: user.sub,
        studentNameSnapshot: original.studentNameSnapshot,
        batchNameSnapshot: original.batchNameSnapshot,
        programNameSnapshot: original.programNameSnapshot,
        completedMutoonSnapshot: original.completedMutoonSnapshot,
        replacedById: null,
      })
      .returning();

    await db
      .update(schema.issuedCertificates)
      .set({ status: 'replaced', updatedAt: sql`now()` })
      .where(eq(schema.issuedCertificates.id, id));

    await db
      .update(schema.issuedCertificates)
      .set({ replacedById: replacement.id, updatedAt: sql`now()` })
      .where(eq(schema.issuedCertificates.id, id));

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_replaced',
      resourceType: 'issued_certificate',
      resourceId: replacement.id,
      payload: { originalCertificateId: id, reason, replacementCertificateId: replacement.id },
    });

    return ok(replacement, 201);
  } catch (error) {
    return err(error);
  }
}
