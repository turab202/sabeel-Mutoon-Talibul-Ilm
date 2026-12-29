import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { hashPassword, generateTempPassword } from '@/lib/auth';
import { getTeacherProtectedRecordCounts } from '@/lib/teacher-safety';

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

    const protectedCounts = await getTeacherProtectedRecordCounts(teachers.map((teacher) => teacher.id));
    const result = teachers.map((t) => ({
      ...t,
      batchIds: assignmentMap[t.id] ?? [],
      protectedRecordCount: protectedCounts.get(t.id) ?? 0,
    }));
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
    const { email, password, fullName, title, timeZone, focusDisciplines, batchIds } = body ?? {};

    if (
      typeof email !== 'string' || !email.includes('@')
      || typeof fullName !== 'string' || !fullName.trim()
      || typeof title !== 'string' || !title.trim()
      || typeof timeZone !== 'string' || !timeZone.trim()
      || (focusDisciplines !== undefined && (!Array.isArray(focusDisciplines) || focusDisciplines.some((value: unknown) => typeof value !== 'string')))
      || (batchIds !== undefined && (!Array.isArray(batchIds) || batchIds.some((value: unknown) => typeof value !== 'string')))
    ) {
      throw new ApiError(400, 'Missing required fields');
    }

    const plainPassword = typeof password === 'string' && password.length > 0 ? password : generateTempPassword();
    const passwordHash = await hashPassword(plainPassword);
    const [newUser, profile] = await db.transaction(async (tx) => {
      const [createdUser] = await tx.insert(schema.users)
        .values({ email: email.toLowerCase().trim(), passwordHash, role: 'teacher', fullName: fullName.trim() })
        .returning();
      const [createdProfile] = await tx.insert(schema.teacherProfiles)
        .values({
          id: createdUser.id,
          title: title.trim(),
          timeZone: timeZone.trim(),
          focusDisciplines: focusDisciplines ?? [],
        })
        .returning();
      if (batchIds?.length) {
        await tx.insert(schema.teacherBatchAssignments).values(
          [...new Set(batchIds as string[])].map((batchId: string) => ({ teacherId: createdUser.id, batchId })),
        );
      }
      await tx.insert(schema.auditLogs).values({
        actorId: user.sub,
        actorRole: user.role,
        action: 'create',
        resourceType: 'teacher',
        resourceId: createdUser.id,
        payload: { fullName: createdUser.fullName, email: createdUser.email },
      });
      return [createdUser, createdProfile] as const;
    });

    return ok({ user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName }, profile, tempPassword: plainPassword }, 201);
  } catch (error) {
    return err(error);
  }
}
