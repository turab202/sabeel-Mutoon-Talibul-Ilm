import { desc, eq } from 'drizzle-orm';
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

    const rows = await db
      .select()
      .from(schema.registrationApplications)
      .where(statusFilter ? eq(schema.registrationApplications.status, statusFilter) : undefined)
      .orderBy(desc(schema.registrationApplications.submittedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
