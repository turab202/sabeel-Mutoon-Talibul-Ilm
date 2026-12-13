import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [row] = await db.select().from(schema.recitalSessions).where(eq(schema.recitalSessions.id, id)).limit(1);
    if (!row) throw new ApiError(404, 'Session not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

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

    if (!updated) throw new ApiError(404, 'Session not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
