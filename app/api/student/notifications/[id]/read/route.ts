import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    const { id } = await params;

    // recipientUserId pin prevents marking anyone else's notification as read.
    const [row] = await db
      .update(schema.notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(schema.notifications.id, id),
          eq(schema.notifications.recipientUserId, user.sub),
        ),
      )
      .returning();

    if (!row) throw new ApiError(404, 'Notification not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}
