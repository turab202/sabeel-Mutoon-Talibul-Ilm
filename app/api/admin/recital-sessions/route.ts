import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const groupIdFilter = searchParams.get('groupId');

    const rows = await db
      .select()
      .from(schema.recitalSessions)
      .where(
        and(
          batchIdFilter ? eq(schema.recitalSessions.batchId, batchIdFilter) : undefined,
          groupIdFilter ? eq(schema.recitalSessions.groupId, groupIdFilter) : undefined,
        ),
      )
      .orderBy(desc(schema.recitalSessions.date));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { groupId, batchId, date, timeLabel, revisionMaterial, zoomLink, instructions } = body ?? {};

    if (!groupId || !batchId || !date || !timeLabel || !revisionMaterial || !zoomLink) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [row] = await db
      .insert(schema.recitalSessions)
      .values({ groupId, batchId, date, timeLabel, revisionMaterial, zoomLink, instructions: instructions ?? null })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
