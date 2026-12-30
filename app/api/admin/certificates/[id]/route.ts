import { eq, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const [row] = await db
      .select()
      .from(schema.certificateTemplates)
      .where(eq(schema.certificateTemplates.id, id))
      .limit(1);

    if (!row) throw new ApiError(404, 'Template not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const body = await request.json();

    const allowed = ['name', 'titleEn', 'titleAr', 'programName', 'orientation', 'status', 'design', 'eligibilityConfig', 'autoIssue'] as const;
    const updates: Record<string, unknown> = { updatedAt: sql`now()` };
    for (const key of allowed) {
      if (key in body) updates[key] = body[key];
    }

    const [row] = await db
      .update(schema.certificateTemplates)
      .set(updates)
      .where(eq(schema.certificateTemplates.id, id))
      .returning();

    if (!row) throw new ApiError(404, 'Template not found');

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_template_updated',
      resourceType: 'certificate_template',
      resourceId: id,
      payload: { fields: Object.keys(updates) },
    });

    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;

    // Archive instead of hard delete to preserve audit trail
    const [row] = await db
      .update(schema.certificateTemplates)
      .set({ status: 'archived', updatedAt: sql`now()` })
      .where(eq(schema.certificateTemplates.id, id))
      .returning();

    if (!row) throw new ApiError(404, 'Template not found');

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_template_archived',
      resourceType: 'certificate_template',
      resourceId: id,
    });

    return ok({ archived: true });
  } catch (error) {
    return err(error);
  }
}
