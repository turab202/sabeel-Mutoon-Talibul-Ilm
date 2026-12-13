import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [row] = await db
      .select({
        id: schema.teacherProfiles.id,
        title: schema.teacherProfiles.title,
        timeZone: schema.teacherProfiles.timeZone,
        focusDisciplines: schema.teacherProfiles.focusDisciplines,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
      })
      .from(schema.teacherProfiles)
      .innerJoin(schema.users, eq(schema.teacherProfiles.id, schema.users.id))
      .where(eq(schema.teacherProfiles.id, id))
      .limit(1);

    if (!row) throw new ApiError(404, 'Teacher not found');

    const assignments = await db
      .select({ batchId: schema.teacherBatchAssignments.batchId })
      .from(schema.teacherBatchAssignments)
      .where(eq(schema.teacherBatchAssignments.teacherId, id));

    return ok({ ...row, batchIds: assignments.map((a) => a.batchId) });
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { fullName, title, timeZone, focusDisciplines } = body ?? {};

    if (fullName !== undefined) {
      await db.update(schema.users).set({ fullName, updatedAt: new Date() }).where(eq(schema.users.id, id));
    }

    const profileUpdate: Record<string, unknown> = {};
    if (title !== undefined) profileUpdate.title = title;
    if (timeZone !== undefined) profileUpdate.timeZone = timeZone;
    if (focusDisciplines !== undefined) profileUpdate.focusDisciplines = focusDisciplines;

    if (Object.keys(profileUpdate).length > 0) {
      await db.update(schema.teacherProfiles).set(profileUpdate).where(eq(schema.teacherProfiles.id, id));
    }

    return ok({ updated: true });
  } catch (error) {
    return err(error);
  }
}
