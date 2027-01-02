import { count, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_users'))) throw new ApiError(403, 'Forbidden');

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '50', 10), 200);
    const offset = Math.max(parseInt(searchParams.get('offset') ?? '0', 10), 0);
    const where = statusFilter ? eq(schema.registrationApplications.status, statusFilter) : undefined;

    const [{ total }] = await db
      .select({ total: count() })
      .from(schema.registrationApplications)
      .where(where);

    const rows = await db
      .select()
      .from(schema.registrationApplications)
      .where(where)
      .orderBy(desc(schema.registrationApplications.submittedAt))
      .limit(limit)
      .offset(offset);

    return ok({ data: rows, total, limit, offset });
  } catch (error) {
    return err(error);
  }
}
