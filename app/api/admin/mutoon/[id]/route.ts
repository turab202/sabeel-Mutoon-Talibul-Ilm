import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { validateMutoonFields } from '@/lib/mutoon-validation';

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
      totalSections, totalLinesOrItems, summary, sampleArabicExcerpt } = body ?? {};

    const [updated] = await db
      .update(schema.mutoonBooks)
      .set({
        title, arabicTitle, author, arabicAuthor,
        discipline: discipline as string, level: level as string,
        totalSections, totalLinesOrItems, summary,
        sampleArabicExcerpt: sampleArabicExcerpt ?? null,
      })
      .where(eq(schema.mutoonBooks.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Mutoon book not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
