import { count, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { validateMutoonFields } from '@/lib/mutoon-validation';
import { writeAuditLog } from '@/lib/audit-log';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [row] = await db
      .select()
      .from(schema.mutoonBooks)
      .where(eq(schema.mutoonBooks.id, id))
      .limit(1);
    if (!row) throw new ApiError(404, 'Mutoon book not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    validateMutoonFields(body ?? {});
    const { title, arabicTitle, author, arabicAuthor, discipline, level,
      totalSections, totalLinesOrItems, summary, sampleArabicExcerpt,
      displayOrder, coverImageUrl, isActive } = body ?? {};

    const [updated] = await db
      .update(schema.mutoonBooks)
      .set({
        title, arabicTitle, author, arabicAuthor,
        discipline: discipline as string, level: level as string,
        totalSections, totalLinesOrItems, summary,
        sampleArabicExcerpt: sampleArabicExcerpt ?? null,
        displayOrder: displayOrder ?? 0,
        coverImageUrl: coverImageUrl ?? null,
        isActive: isActive ?? true,
      })
      .where(eq(schema.mutoonBooks.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Mutoon book not found');
    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'update',
      resourceType: 'mutoon',
      resourceId: id,
      payload: { title: updated.title, isActive: updated.isActive },
    });
    return ok(updated);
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

    const [book] = await db.select({ id: schema.mutoonBooks.id, title: schema.mutoonBooks.title })
      .from(schema.mutoonBooks)
      .where(eq(schema.mutoonBooks.id, id))
      .limit(1);
    if (!book) throw new ApiError(404, 'Mutoon book not found');

    const dependencies = await Promise.all([
      db.select({ value: count() }).from(schema.courses).where(eq(schema.courses.mutoonId, id)),
      db.select({ value: count() }).from(schema.batchCompletedMutoon).where(eq(schema.batchCompletedMutoon.mutoonId, id)),
      db.select({ value: count() }).from(schema.batches).where(eq(schema.batches.currentMutoonId, id)),
      db.select({ value: count() }).from(schema.assignments).where(eq(schema.assignments.mutoonId, id)),
      db.select({ value: count() }).from(schema.lessons).where(eq(schema.lessons.mutoonId, id)),
      db.select({ value: count() }).from(schema.weeklyPortionPacks).where(eq(schema.weeklyPortionPacks.mutoonId, id)),
      db.select({ value: count() }).from(schema.examinations).where(eq(schema.examinations.mutoonId, id)),
    ]);
    const protectedRecords = dependencies.reduce((total, [row]) => total + Number(row?.value ?? 0), 0);
    if (protectedRecords > 0) {
      throw new ApiError(
        409,
        'This Mutoon is used by batch curricula or has learning or academic records. Deactivate it to preserve that history.',
      );
    }

    await db.delete(schema.mutoonBooks).where(eq(schema.mutoonBooks.id, id));
    await writeAuditLog({
      actorId: user.sub,
      actorRole: user.role,
      action: 'delete',
      resourceType: 'mutoon',
      resourceId: id,
      payload: { title: book.title },
    });
    return ok({ deleted: true });
  } catch (error) {
    return err(error);
  }
}
