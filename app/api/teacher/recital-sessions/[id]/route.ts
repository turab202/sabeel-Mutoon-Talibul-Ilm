import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    const { id } = await params;

    const [session] = await db
      .select()
      .from(schema.recitalSessions)
      .where(eq(schema.recitalSessions.id, id))
      .limit(1);

    if (!session) throw new ApiError(404, 'Session not found');
    if (!ids.includes(session.batchId)) throw new ApiError(403, 'Session not in your batches');

    const body = await request.json();
    const { date, timeLabel, revisionMaterial, zoomLink, instructions } = body ?? {};

    const [updated] = await db
      .update(schema.recitalSessions)
      .set({
        ...(date !== undefined && { date }),
        ...(timeLabel !== undefined && { timeLabel }),
        ...(revisionMaterial !== undefined && { revisionMaterial }),
        ...(zoomLink !== undefined && { zoomLink }),
        ...(instructions !== undefined && { instructions }),
        updatedAt: new Date(),
      })
      .where(eq(schema.recitalSessions.id, id))
      .returning();

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
