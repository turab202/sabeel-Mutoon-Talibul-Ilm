import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const { id } = await params;
    const batchIds = user.teacherBatchIds ?? [];

    const [exam] = await db.select().from(schema.examinations).where(eq(schema.examinations.id, id)).limit(1);
    if (!exam) throw new ApiError(404, 'Examination not found');
    if (!batchIds.includes(exam.batchId)) throw new ApiError(403, 'Examination is not in your batches');

    const [updated] = await db
      .update(schema.examinations)
      .set({ availabilityStatus: 'completed', updatedAt: new Date() })
      .where(eq(schema.examinations.id, id))
      .returning();

    await writeAuditLog({
      db,
      examinationId: id,
      actorId: user.sub,
      action: 'results_published',
      resourceType: 'examination',
      resourceId: id,
    });

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
