import { desc, eq, inArray } from 'drizzle-orm';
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
      .from(schema.recitalSessions)
      .where(inArray(schema.recitalSessions.batchId, ids))
      .orderBy(desc(schema.recitalSessions.date));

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
    const { groupId, batchId, date, timeLabel, revisionMaterial, zoomLink, instructions } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!groupId || !date || !timeLabel || !revisionMaterial || !zoomLink) {
      throw new ApiError(400, 'Missing required fields');
    }

    // Verify group belongs to teacher's batch
    const [group] = await db
      .select()
      .from(schema.recitalGroups)
      .where(eq(schema.recitalGroups.id, groupId))
      .limit(1);
    if (!group || !group.batchId || !ids.includes(group.batchId)) throw new ApiError(403, 'Group not in your batches');

    const [row] = await db
      .insert(schema.recitalSessions)
      .values({ groupId, batchId, date, timeLabel, revisionMaterial, zoomLink, instructions: instructions ?? null })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
