import { eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const batchIds = batchIdFilter
      ? ids.includes(batchIdFilter) ? [batchIdFilter] : []
      : ids;

    if (batchIds.length === 0) return ok([]);

    const rows = await db
      .select({
        id: schema.studentProfiles.id,
        batchId: schema.studentProfiles.batchId,
        recitalGroupId: schema.studentProfiles.recitalGroupId,
        timeZone: schema.studentProfiles.timeZone,
        status: schema.studentProfiles.status,
        dailyThathbeetStreak: schema.studentProfiles.dailyThathbeetStreak,
        fullName: schema.users.fullName,
        email: schema.users.email,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(inArray(schema.studentProfiles.batchId, batchIds));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
