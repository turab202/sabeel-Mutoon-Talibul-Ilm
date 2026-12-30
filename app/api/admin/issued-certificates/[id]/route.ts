import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const [row] = await db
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
      .where(eq(schema.issuedCertificates.id, id))
      .limit(1);

    if (!row) throw new ApiError(404, 'Certificate not found');

    return ok({
      ...row.cert,
      templateName: row.templateName,
      templateTitleEn: row.templateTitleEn,
      templateTitleAr: row.templateTitleAr,
      templateDesign: row.templateDesign,
      templateOrientation: row.templateOrientation,
    });
  } catch (error) {
    return err(error);
  }
}
