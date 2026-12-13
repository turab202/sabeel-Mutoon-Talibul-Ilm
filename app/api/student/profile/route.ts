import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { isWeeklyThathbeetActive } from '@/lib/scoring';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const [row] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        fullName: schema.users.fullName,
        batchId: schema.studentProfiles.batchId,
        batchCode: schema.batches.code,
        batchName: schema.batches.name,
        timeZone: schema.studentProfiles.timeZone,
        enrolledAt: schema.studentProfiles.enrolledAt,
        status: schema.studentProfiles.status,
        dailyThathbeetStreak: schema.studentProfiles.dailyThathbeetStreak,
        weeklyThathbeetOverride: schema.batches.weeklyThathbeetOverride,
      })
      .from(schema.users)
      .innerJoin(schema.studentProfiles, eq(schema.studentProfiles.id, schema.users.id))
      .innerJoin(schema.batches, eq(schema.studentProfiles.batchId, schema.batches.id))
      .where(eq(schema.users.id, user.sub))
      .limit(1);
    if (!row) throw new ApiError(404, 'Profile not found');

    const [settings] = await db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.id, 1))
      .limit(1);

    const weeklyThathbeetActive = settings
      ? isWeeklyThathbeetActive(
          row.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled',
          settings.weeklyThathbeetDefaultEnabled,
        )
      : false;

    return ok({ ...row, role: user.role, weeklyThathbeetActive });
  } catch (error) {
    return err(error);
  }
}

// Students may only edit their display name and time zone. Batch, status, email,
// and role are administrative fields and are intentionally not writable here.
export async function PUT(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');

    const body = await request.json();
    const { fullName, timeZone } = body ?? {};

    if (!fullName || !timeZone) {
      throw new ApiError(400, 'fullName and timeZone are required');
    }

    await db
      .update(schema.users)
      .set({ fullName, updatedAt: new Date() })
      .where(eq(schema.users.id, user.sub));

    const [profile] = await db
      .update(schema.studentProfiles)
      .set({ timeZone })
      .where(eq(schema.studentProfiles.id, user.sub))
      .returning();

    return ok(profile);
  } catch (error) {
    return err(error);
  }
}
