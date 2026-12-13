import { and, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'view_all_results'))) throw new ApiError(403, 'Forbidden');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const weekFilter = searchParams.get('weekNumber');
    const statusFilter = searchParams.get('status');

    const rows = await db
      .select()
      .from(schema.weeklyResultRecords)
      .where(
        and(
          batchIdFilter ? eq(schema.weeklyResultRecords.batchId, batchIdFilter) : undefined,
          weekFilter ? eq(schema.weeklyResultRecords.weekNumber, parseInt(weekFilter)) : undefined,
          statusFilter ? eq(schema.weeklyResultRecords.status, statusFilter) : undefined,
        ),
      )
      .orderBy(desc(schema.weeklyResultRecords.weekNumber));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
