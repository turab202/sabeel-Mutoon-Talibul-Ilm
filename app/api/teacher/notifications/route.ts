import { and, desc, eq, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');

    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true';

    const rows = await db
      .select()
      .from(schema.notifications)
      .where(
        and(
          eq(schema.notifications.recipientUserId, user.sub),
          unreadOnly ? isNull(schema.notifications.readAt) : undefined,
        ),
      )
      .orderBy(desc(schema.notifications.createdAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
