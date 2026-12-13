import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { validateMutoonFields } from '@/lib/mutoon-validation';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const rows = await db.select().from(schema.mutoonBooks);
    return ok(rows);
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
      totalSections, totalLinesOrItems, summary, sampleArabicExcerpt } = body ?? {};

    const [row] = await db
      .insert(schema.mutoonBooks)
      .values({
        title, arabicTitle, author, arabicAuthor, discipline, level,
        totalSections, totalLinesOrItems, summary,
        sampleArabicExcerpt: sampleArabicExcerpt ?? null,
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
