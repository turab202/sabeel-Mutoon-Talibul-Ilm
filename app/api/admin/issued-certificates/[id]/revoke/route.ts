import { eq, sql } from 'drizzle-orm';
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
    const { reason } = body ?? {};

    if (!reason || typeof reason !== 'string' || reason.trim().length === 0)
      throw new ApiError(400, 'A revocation reason is required');

    const [cert] = await db
      .select()
      .from(schema.issuedCertificates)
      .where(eq(schema.issuedCertificates.id, id))
      .limit(1);

    if (!cert) throw new ApiError(404, 'Certificate not found');
    if (cert.status === 'revoked') return ok({ revoked: true, alreadyRevoked: true });

    const [updated] = await db
      .update(schema.issuedCertificates)
      .set({
        status: 'revoked',
        revokedAt: sql`now()`,
        revokedBy: user.sub,
        revocationReason: reason.trim(),
        updatedAt: sql`now()`,
      })
      .where(eq(schema.issuedCertificates.id, id))
      .returning();

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_revoked',
      resourceType: 'issued_certificate',
      resourceId: id,
      payload: { reason: reason.trim() },
    });

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
