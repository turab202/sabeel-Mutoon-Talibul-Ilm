import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { ok, err } from '@/lib/api-helpers';

export async function GET(_request: Request, { params }: { params: Promise<{ number: string }> }) {
  try {
    const { number } = await params;

    const [row] = await db
      .select({
        cert: schema.issuedCertificates,
        templateTitleEn: schema.certificateTemplates.titleEn,
        templateTitleAr: schema.certificateTemplates.titleAr,
        programName: schema.certificateTemplates.programName,
      })
      .from(schema.issuedCertificates)
      .innerJoin(
        schema.certificateTemplates,
        eq(schema.issuedCertificates.templateId, schema.certificateTemplates.id),
      )
      .where(eq(schema.issuedCertificates.certificateNumber, number))
      .limit(1);

    if (!row) {
      return ok({
        valid: false,
        status: 'not_found',
        message: 'No certificate found with this ID.',
      });
    }

    const cert = row.cert;
    const isRevoked = cert.status === 'revoked';
    const isValid = cert.status === 'published';

    return ok({
      valid: isValid,
      status: cert.status,
      certificateNumber: cert.certificateNumber,
      studentName: cert.studentNameSnapshot,
      programName: row.programName,
      batchName: cert.batchNameSnapshot,
      titleEn: row.templateTitleEn,
      titleAr: row.templateTitleAr,
      issueDate: cert.issueDate,
      issuingInstitution: 'Sabeelun Najaah',
      revokedAt: isRevoked ? cert.revokedAt : null,
      revocationReason: isRevoked ? cert.revocationReason : null,
      message: isRevoked
        ? 'This certificate has been revoked.'
        : isValid
        ? 'This certificate is valid and authentic.'
        : 'This certificate has not been published.',
    });
  } catch (error) {
    return err(error);
  }
}
