import { and, desc, eq, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) return ok([]);

    const rows = await db
      .select()
      .from(schema.announcements)
      .where(
        and(
          or(
            eq(schema.announcements.audience, 'all'),
            and(
              eq(schema.announcements.audience, 'batch'),
              eq(schema.announcements.batchId, user.batchId),
            ),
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
