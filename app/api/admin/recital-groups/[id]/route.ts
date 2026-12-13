import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [row] = await db.select().from(schema.recitalGroups).where(eq(schema.recitalGroups.id, id)).limit(1);
    if (!row) throw new ApiError(404, 'Recital group not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { name, dayOfWeek, timeUtc, displaySchedule, timeZone, zoomMeetingLink, teacherId } = body ?? {};

    // Live-edit: zoomMeetingLink change takes effect immediately on next read
    const [updated] = await db
      .update(schema.recitalGroups)
      .set({
        ...(name !== undefined && { name }),
        ...(dayOfWeek !== undefined && { dayOfWeek }),
        ...(timeUtc !== undefined && { timeUtc }),
        ...(displaySchedule !== undefined && { displaySchedule }),
        ...(timeZone !== undefined && { timeZone }),
        ...(zoomMeetingLink !== undefined && { zoomMeetingLink }),
        ...(teacherId !== undefined && { teacherId }),
      })
      .where(eq(schema.recitalGroups.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Recital group not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
