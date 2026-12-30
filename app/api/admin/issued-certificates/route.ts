import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { searchParams } = new URL(request.url);
    const batchId = searchParams.get('batchId');
    const templateId = searchParams.get('templateId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const conditions = [];
    if (batchId) conditions.push(eq(schema.issuedCertificates.batchId, batchId));
    if (templateId) conditions.push(eq(schema.issuedCertificates.templateId, templateId));
    if (status) conditions.push(eq(schema.issuedCertificates.status, status));
    if (search) {
      conditions.push(
        or(
          ilike(schema.issuedCertificates.studentNameSnapshot, `%${search}%`),
          ilike(schema.issuedCertificates.certificateNumber, `%${search}%`),
        ),
      );
    }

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
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(schema.issuedCertificates.createdAt));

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
