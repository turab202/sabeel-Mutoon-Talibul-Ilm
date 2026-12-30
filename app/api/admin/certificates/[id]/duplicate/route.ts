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
    const [source] = await db
      .select()
      .from(schema.certificateTemplates)
      .where(eq(schema.certificateTemplates.id, id))
      .limit(1);

    if (!source) throw new ApiError(404, 'Template not found');

    const [copy] = await db
      .insert(schema.certificateTemplates)
      .values({
        name: `${source.name} (Copy)`,
        titleEn: source.titleEn,
        titleAr: source.titleAr,
        programName: source.programName,
        orientation: source.orientation,
        status: 'draft',
        design: source.design as Record<string, unknown>,
        eligibilityConfig: source.eligibilityConfig as Record<string, unknown>,
        autoIssue: false,
        createdBy: user.sub,
      })
      .returning();

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_template_duplicated',
      resourceType: 'certificate_template',
      resourceId: copy.id,
      payload: { sourceId: id },
    });

    return ok(copy, 201);
  } catch (error) {
    return err(error);
  }
}
