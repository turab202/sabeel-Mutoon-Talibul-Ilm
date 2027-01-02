import { and, count, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { hashPassword, generateTempPassword } from '@/lib/auth';
import { sendWelcomeEmail } from '@/lib/email';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const statusFilter = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '100', 10), 200);
    const offset = Math.max(parseInt(searchParams.get('offset') ?? '0', 10), 0);

    const conditions = [];
    if (batchIdFilter) conditions.push(eq(schema.studentProfiles.batchId, batchIdFilter));
    if (statusFilter) conditions.push(eq(schema.studentProfiles.status, statusFilter));
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await db
      .select({ total: count() })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(where);

    const rows = await db
      .select({
        id: schema.studentProfiles.id,
        batchId: schema.studentProfiles.batchId,
        recitalGroupId: schema.studentProfiles.recitalGroupId,
        timeZone: schema.studentProfiles.timeZone,
        enrolledAt: schema.studentProfiles.enrolledAt,
        status: schema.studentProfiles.status,
        dailyThathbeetStreak: schema.studentProfiles.dailyThathbeetStreak,
        completedAssignments: schema.studentProfiles.completedAssignments,
        totalAssigned: schema.studentProfiles.totalAssigned,
        fullName: schema.users.fullName,
        email: schema.users.email,
        isActive: schema.users.isActive,
        createdAt: schema.users.createdAt,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(where)
      .limit(limit)
      .offset(offset);

    return ok({ data: rows, total, limit, offset });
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
    const { email, password, fullName, batchId, timeZone, recitalGroupId } = body ?? {};

    if (!email || !fullName || !batchId || !timeZone) {
      throw new ApiError(400, 'Missing required fields');
    }

    const plainPassword = typeof password === 'string' && password.length > 0 ? password : generateTempPassword();
    const passwordHash = await hashPassword(plainPassword);
    const today = new Date().toISOString().slice(0, 10);

    const [newUser] = await db
      .insert(schema.users)
      .values({ email, passwordHash, role: 'student', fullName })
      .returning();

    const [profile] = await db
      .insert(schema.studentProfiles)
      .values({
        id: newUser.id, batchId,
        recitalGroupId: recitalGroupId ?? null,
        timeZone, enrolledAt: today, status: 'active',
      })
      .returning();

    // Best-effort welcome email — non-fatal if email service is unavailable
    let emailSent = false;
    try {
      await sendWelcomeEmail(email, fullName, plainPassword, 'student');
      emailSent = true;
    } catch {
      // Email failure is non-fatal; admin can share credentials manually
    }

    return ok({ user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName }, profile, tempPassword: plainPassword, emailSent }, 201);
  } catch (error) {
    if (
      error !== null &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code: string }).code === '23505'
    ) {
      return err(new ApiError(409, 'An account with this email already exists'));
    }
    return err(error);
  }
}
