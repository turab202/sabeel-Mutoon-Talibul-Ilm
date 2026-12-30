import { eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';
import { getBuiltinTemplate } from '@/lib/builtinCertificateTemplates';

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { templateId, builtinId } = body ?? {};
    if (!templateId || !builtinId) throw new ApiError(400, 'templateId and builtinId are required');

    const builtin = getBuiltinTemplate(builtinId as string);
    if (!builtin) throw new ApiError(404, `Built-in template "${builtinId}" not found`);

    const [row] = await db
      .update(schema.certificateTemplates)
      .set({
        name: builtin.name,
        titleEn: builtin.titleEn,
        titleAr: builtin.titleAr,
        programName: builtin.programName,
        orientation: builtin.orientation,
        design: { ...builtin.design, builtinId: builtin.builtinId } as unknown as Record<string, unknown>,
        eligibilityConfig: builtin.eligibilityConfig as unknown as Record<string, unknown>,
        updatedAt: sql`now()`,
      })
      .where(eq(schema.certificateTemplates.id, templateId as string))
      .returning();

    if (!row) throw new ApiError(404, 'Template not found');

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_template_reset_to_builtin',
      resourceType: 'certificate_template',
      resourceId: templateId as string,
      payload: { builtinId },
    });

    return ok({ reset: true, template: row });
  } catch (error) {
    return err(error);
  }
}
