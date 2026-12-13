import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const rows = await db
      .select()
      .from(schema.announcements)
      .where(
        and(
          or(
            eq(schema.announcements.audience, 'teachers'),
            eq(schema.announcements.audience, 'all'),
          ),
          or(
            isNull(schema.announcements.batchId),
            ids.length > 0 ? inArray(schema.announcements.batchId, ids) : undefined,
          ),
          eq(schema.announcements.archived, false),
        ),
      )
      .orderBy(desc(schema.announcements.publishedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
