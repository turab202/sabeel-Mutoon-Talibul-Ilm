import { and, eq, isNull } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err } from '@/lib/api-helpers';

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const updated = await db
      .update(schema.notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(schema.notifications.recipientUserId, user.sub),
          isNull(schema.notifications.readAt),
        ),
      )
      .returning();

    return ok({ updated: updated.length });
  } catch (error) {
    return err(error);
  }
}
