import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const rows = await db
      .select({
        cert: schema.issuedCertificates,
        templateName: schema.certificateTemplates.name,
        templateTitleEn: schema.certificateTemplates.titleEn,
        templateTitleAr: schema.certificateTemplates.titleAr,
        templateDesign: schema.certificateTemplates.design,
        templateOrientation: schema.certificateTemplates.orientation,
      })
      .from(schema.issuedCertificates)
      .innerJoin(
        schema.certificateTemplates,
        eq(schema.issuedCertificates.templateId, schema.certificateTemplates.id),
      )
      .where(
        and(
          eq(schema.issuedCertificates.studentId, user.sub),
          eq(schema.issuedCertificates.status, 'published'),
        ),
      )
      .orderBy(desc(schema.issuedCertificates.issueDate));

    return ok(
      rows.map((r) => ({
        ...r.cert,
        templateName: r.templateName,
        templateTitleEn: r.templateTitleEn,
        templateTitleAr: r.templateTitleAr,
        templateDesign: r.templateDesign,
        templateOrientation: r.templateOrientation,
      })),
    );
  } catch (error) {
    return err(error);
  }
}
