import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { hashPassword, generateTempPassword } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');

    const teachers = await db
      .select({
        id: schema.teacherProfiles.id,
        title: schema.teacherProfiles.title,
        timeZone: schema.teacherProfiles.timeZone,
        focusDisciplines: schema.teacherProfiles.focusDisciplines,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
        createdAt: schema.users.createdAt,
      })
      .from(schema.teacherProfiles)
      .innerJoin(schema.users, eq(schema.teacherProfiles.id, schema.users.id));

    const assignments = await db.select().from(schema.teacherBatchAssignments);
    const assignmentMap: Record<string, string[]> = {};
    for (const a of assignments) {
      if (!assignmentMap[a.teacherId]) assignmentMap[a.teacherId] = [];
      assignmentMap[a.teacherId].push(a.batchId);
    }

    const result = teachers.map((t) => ({ ...t, batchIds: assignmentMap[t.id] ?? [] }));
    return ok(result);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { email, password, fullName, title, timeZone, focusDisciplines } = body ?? {};

    if (!email || !fullName || !title || !timeZone) {
      throw new ApiError(400, 'Missing required fields');
    }

    const plainPassword = typeof password === 'string' && password.length > 0 ? password : generateTempPassword();
    const passwordHash = await hashPassword(plainPassword);
    const [newUser] = await db
      .insert(schema.users)
      .values({ email, passwordHash, role: 'teacher', fullName })
      .returning();

    const [profile] = await db
      .insert(schema.teacherProfiles)
      .values({ id: newUser.id, title, timeZone, focusDisciplines: focusDisciplines ?? [] })
      .returning();

    return ok({ user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName }, profile, tempPassword: plainPassword }, 201);
  } catch (error) {
    return err(error);
  }
}
