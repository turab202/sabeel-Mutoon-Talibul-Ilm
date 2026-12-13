import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const recipientFilter = searchParams.get('recipientUserId');

    const rows = await db
      .select()
      .from(schema.notifications)
      .where(
        recipientFilter ? eq(schema.notifications.recipientUserId, recipientFilter) : undefined,
      )
      .orderBy(desc(schema.notifications.createdAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const body = await request.json();
    const { title, message, href, recipientUserIds, recipientRole } = body ?? {};

    if (!title || !message || !href || !recipientRole) {
      throw new ApiError(400, 'title, message, href, and recipientRole are required');
    }
    if (!Array.isArray(recipientUserIds) || recipientUserIds.length === 0) {
      throw new ApiError(400, 'recipientUserIds must be a non-empty array');
    }

    const rows = await db
      .insert(schema.notifications)
      .values(
        recipientUserIds.map((recipientUserId: string) => ({
          recipientUserId, recipientRole, title, message, href,
        })),
      )
      .returning();

    return ok({ sent: rows.length }, 201);
  } catch (error) {
    return err(error);
  }
}
