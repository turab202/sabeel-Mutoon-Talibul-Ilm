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
    const [cert] = await db
      .select()
      .from(schema.issuedCertificates)
      .where(eq(schema.issuedCertificates.id, id))
      .limit(1);

    if (!cert) throw new ApiError(404, 'Certificate not found');
    if (cert.status === 'revoked') throw new ApiError(400, 'Cannot publish a revoked certificate');
    if (cert.status === 'published') return ok({ published: true, alreadyPublished: true });

    const [updated] = await db
      .update(schema.issuedCertificates)
      .set({ status: 'published', publishedAt: sql`now()`, updatedAt: sql`now()` })
      .where(eq(schema.issuedCertificates.id, id))
      .returning();

    // Notify student
    await db.insert(schema.notifications).values({
      recipientUserId: cert.studentId,
      recipientRole: 'student',
      title: 'Your Certificate is Ready',
      message: 'Your certificate has been published. View it in My Certificates.',
      href: '/student/certificates',
    });

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_published',
      resourceType: 'issued_certificate',
      resourceId: id,
    });

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
