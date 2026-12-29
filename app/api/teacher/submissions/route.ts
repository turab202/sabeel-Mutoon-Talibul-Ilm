import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

const VALID_CATEGORIES = ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'] as const;
const VALID_STATUSES = ['all', 'submitted', 'not_submitted'] as const;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const { searchParams } = new URL(request.url);
    const batchIdParam = searchParams.get('batchId');
    const categoryParam = searchParams.get('category');
    const dateParam = searchParams.get('date');
    const statusParam = searchParams.get('status');

    // Validate category if provided
    if (categoryParam && !(VALID_CATEGORIES as readonly string[]).includes(categoryParam)) {
      throw new ApiError(400, `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}`);
    }

    // Validate status if provided
    if (statusParam && !(VALID_STATUSES as readonly string[]).includes(statusParam)) {
      throw new ApiError(400, `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
    }

    // Scope to teacher's batches; 403 if batchId not in teacher's ids
    if (batchIdParam && !ids.includes(batchIdParam)) {
      throw new ApiError(403, 'Forbidden');
    }
    const batchIds = batchIdParam ? [batchIdParam] : ids;

    // Build filter conditions
    const conditions = [inArray(schema.audioSubmissions.batchId, batchIds)];

    if (categoryParam) {
      conditions.push(eq(schema.audioSubmissions.category, categoryParam));
    }

    if (dateParam) {
      conditions.push(
        or(
          eq(schema.audioSubmissions.assignedDate, dateParam),
          eq(schema.audioSubmissions.submissionDate, dateParam),
        )!,
      );
    }

    if (statusParam && statusParam !== 'all') {
      if (statusParam === 'not_submitted') {
        conditions.push(eq(schema.audioSubmissions.status, 'not_submitted'));
      } else if (statusParam === 'submitted') {
        // submitted = anything that is not 'not_submitted' and not 'draft'
        conditions.push(
          and(
            eq(schema.audioSubmissions.status, 'submitted'),
          )!,
        );
      }
    }

    const rows = await db
      .select({
        id: schema.audioSubmissions.id,
        studentId: schema.audioSubmissions.studentId,
        studentFullName: schema.users.fullName,
        batchId: schema.audioSubmissions.batchId,
        batchCode: schema.batches.code,
        assignmentId: schema.audioSubmissions.assignmentId,
        category: schema.audioSubmissions.category,
        mutoonTitle: schema.audioSubmissions.mutoonTitle,
        portionLabel: schema.audioSubmissions.portionLabel,
        status: schema.audioSubmissions.status,
        assignedDate: schema.audioSubmissions.assignedDate,
        submissionDate: schema.audioSubmissions.submissionDate,
        submittedAt: schema.audioSubmissions.submittedAt,
        durationSeconds: schema.audioSubmissions.durationSeconds,
        attemptNumber: schema.audioSubmissions.attemptNumber,
      })
      .from(schema.audioSubmissions)
      .innerJoin(schema.users, eq(schema.audioSubmissions.studentId, schema.users.id))
      .innerJoin(schema.batches, eq(schema.audioSubmissions.batchId, schema.batches.id))
      .where(and(...conditions))
      .orderBy(desc(schema.audioSubmissions.submittedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
