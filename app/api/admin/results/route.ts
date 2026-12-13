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
    const courseIdFilter = searchParams.get('courseId');
    const statusFilter = searchParams.get('status');

    const rows = await db
      .select({
        record: schema.studentResultRecords,
        studentName: schema.users.fullName,
        studentEmail: schema.users.email,
        batchCode: schema.batches.code,
        batchName: schema.batches.name,
      })
      .from(schema.studentResultRecords)
      .innerJoin(schema.users, eq(schema.studentResultRecords.studentId, schema.users.id))
      .innerJoin(schema.batches, eq(schema.studentResultRecords.batchId, schema.batches.id))
      .where(
        and(
          batchIdFilter ? eq(schema.studentResultRecords.batchId, batchIdFilter) : undefined,
          courseIdFilter ? eq(schema.studentResultRecords.courseId, courseIdFilter) : undefined,
          statusFilter ? eq(schema.studentResultRecords.status, statusFilter) : undefined,
        ),
      )
      .orderBy(desc(schema.studentResultRecords.updatedAt));

    return ok(rows.map((r) => ({ ...r.record, studentName: r.studentName, studentEmail: r.studentEmail, batchCode: r.batchCode, batchName: r.batchName })));
  } catch (error) {
    return err(error);
  }
}
