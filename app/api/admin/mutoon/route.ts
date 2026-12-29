import { asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { validateMutoonFields } from '@/lib/mutoon-validation';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const rows = await db.select().from(schema.mutoonBooks).orderBy(
      asc(schema.mutoonBooks.displayOrder),
      asc(schema.mutoonBooks.title),
    );
    const courses = await db.select({
      batchId: schema.courses.batchId,
      mutoonId: schema.courses.mutoonId,
    }).from(schema.courses).where(eq(schema.courses.isAssigned, true));
    const batchIdsByMutoon = new Map<string, string[]>();
    for (const course of courses) {
      const batchIds = batchIdsByMutoon.get(course.mutoonId) ?? [];
      batchIds.push(course.batchId);
      batchIdsByMutoon.set(course.mutoonId, batchIds);
    }
    return ok(rows.map((row) => ({
      ...row,
      usedByBatchIds: batchIdsByMutoon.get(row.id) ?? [],
    })));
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
    validateMutoonFields(body ?? {});
    const { title, arabicTitle, author, arabicAuthor, discipline, level,
      totalSections, totalLinesOrItems, summary, sampleArabicExcerpt,
      displayOrder, coverImageUrl, isActive } = body ?? {};

    const [row] = await db
      .insert(schema.mutoonBooks)
      .values({
        title, arabicTitle, author, arabicAuthor, discipline, level,
        totalSections, totalLinesOrItems, summary,
        sampleArabicExcerpt: sampleArabicExcerpt ?? null,
        displayOrder: displayOrder ?? 0,
        coverImageUrl: coverImageUrl ?? null,
        isActive: isActive ?? true,
      })
      .returning();

    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'create',
      resourceType: 'mutoon',
      resourceId: row.id,
      payload: { title: row.title },
    });
    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
