import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');

    const [row] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        fullName: schema.users.fullName,
        title: schema.teacherProfiles.title,
        timeZone: schema.teacherProfiles.timeZone,
        focusDisciplines: schema.teacherProfiles.focusDisciplines,
      })
      .from(schema.users)
      .innerJoin(schema.teacherProfiles, eq(schema.teacherProfiles.id, schema.users.id))
      .where(eq(schema.users.id, user.sub))
      .limit(1);

    if (!row) throw new ApiError(404, 'Teacher profile not found');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

// Teachers may edit their display name, title, and time zone.
// Email and role are administrative fields and are not writable here.
export async function PUT(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');

    const body = await request.json();
    const { fullName, title, timeZone } = body ?? {};

    if (!fullName || !title || !timeZone) {
      throw new ApiError(400, 'fullName, title, and timeZone are required');
    }

    await db
      .update(schema.users)
      .set({ fullName, updatedAt: new Date() })
      .where(eq(schema.users.id, user.sub));

    await db
      .update(schema.teacherProfiles)
      .set({ title, timeZone })
      .where(eq(schema.teacherProfiles.id, user.sub));

    return ok({ updated: true });
  } catch (error) {
    return err(error);
  }
}
