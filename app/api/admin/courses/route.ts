import { desc, eq } from 'drizzle-orm';import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

const COURSE_STATUSES = ['active', 'completed', 'upcoming'];

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const rows = await db
      .select()
      .from(schema.courses)
      .where(batchIdFilter ? eq(schema.courses.batchId, batchIdFilter) : undefined)
      .orderBy(desc(schema.courses.createdAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { batchId, mutoonId, teacherId, title, arabicTitle, status } = body ?? {};

    if (!batchId || !mutoonId || !title || !arabicTitle || !status) {
      throw new ApiError(400, 'Missing required fields');
    }
    if (!COURSE_STATUSES.includes(status)) {
      throw new ApiError(400, 'status must be active, completed, or upcoming');
    }

    try {
      const [row] = await db
        .insert(schema.courses)
        .values({ batchId, mutoonId, teacherId: teacherId ?? null, title, arabicTitle, status })
        .returning();
      return ok(row, 201);
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : '';
      if (msg.includes('courses_batch_mutoon_unique') || msg.includes('duplicate')) {
        throw new ApiError(409, 'A course for this batch and mutoon already exists');
      }
      throw dbErr;
    }
  } catch (error) {
    return err(error);
  }
}
