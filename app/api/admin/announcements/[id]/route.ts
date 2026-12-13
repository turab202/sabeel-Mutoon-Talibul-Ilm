import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const body = await request.json();
    const { title, body: announcementBody, archived, expiresAt, attachmentTitle, attachmentUrl, priority } = body ?? {};

    const [updated] = await db
      .update(schema.announcements)
      .set({
        ...(title !== undefined && { title }),
        ...(announcementBody !== undefined && { body: announcementBody }),
        ...(archived !== undefined && { archived }),
        ...(expiresAt !== undefined && { expiresAt }),
        ...(attachmentTitle !== undefined && { attachmentTitle }),
        ...(attachmentUrl !== undefined && { attachmentUrl }),
        ...(priority !== undefined && { priority }),
        updatedAt: new Date(),
      })
      .where(eq(schema.announcements.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Announcement not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

// Soft delete: announcements are communication history, so the DELETE verb
// archives the row rather than removing it.
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [updated] = await db
      .update(schema.announcements)
      .set({ archived: true, updatedAt: new Date() })
      .where(eq(schema.announcements.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Announcement not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
