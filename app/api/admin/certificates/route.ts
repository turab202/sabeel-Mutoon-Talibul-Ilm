import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const rows = await db
      .select()
      .from(schema.certificateTemplates)
      .orderBy(desc(schema.certificateTemplates.updatedAt));

    return ok(rows.map(mapTemplate));
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { name, titleEn, titleAr, programName, orientation, design, eligibilityConfig, autoIssue } = body ?? {};

    if (!name || !titleEn || !titleAr) throw new ApiError(400, 'name, titleEn, and titleAr are required');

    const [row] = await db
      .insert(schema.certificateTemplates)
      .values({
        name,
        titleEn,
        titleAr,
        programName: programName ?? 'Sabeelun Najaah',
        orientation: orientation ?? 'landscape',
        design: design ?? {},
        eligibilityConfig: eligibilityConfig ?? {},
        autoIssue: autoIssue ?? false,
        createdBy: user.sub,
      })
      .returning();

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'certificate_template_created',
      resourceType: 'certificate_template',
      resourceId: row.id,
      payload: { name },
    });

    return ok(mapTemplate(row), 201);
  } catch (error) {
    return err(error);
  }
}

function mapTemplate(row: typeof schema.certificateTemplates.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    titleEn: row.titleEn,
    titleAr: row.titleAr,
    programName: row.programName,
    orientation: row.orientation,
    status: row.status,
    design: row.design,
    eligibilityConfig: row.eligibilityConfig,
    autoIssue: row.autoIssue,
    createdBy: row.createdBy,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
