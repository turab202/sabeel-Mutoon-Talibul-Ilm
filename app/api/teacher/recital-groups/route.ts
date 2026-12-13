import { eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.recitalGroups)
      .where(inArray(schema.recitalGroups.batchId, ids));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const body = await request.json();
    const { batchId, name, dayOfWeek, timeUtc, displaySchedule, timeZone, zoomMeetingLink } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!name || !dayOfWeek || !timeUtc || !displaySchedule || !timeZone || !zoomMeetingLink) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [row] = await db
      .insert(schema.recitalGroups)
      .values({ batchId, name, dayOfWeek, timeUtc, displaySchedule, timeZone, zoomMeetingLink })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
