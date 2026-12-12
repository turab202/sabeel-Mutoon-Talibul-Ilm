import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

const VALID_STATUSES = ['upcoming', 'open', 'completed'] as const;

async function fetchExam(id: string) {
  const [exam] = await db.select().from(schema.examinations).where(eq(schema.examinations.id, id)).limit(1);
  if (!exam) throw new ApiError(404, 'Examination not found');
  return exam;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    return ok(await fetchExam(id));
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    await fetchExam(id);

    const body = await request.json();
    const { title, scheduledDate, timeSlot, timeZone, zoomLink, googleFormUrl } = body ?? {};

    const [updated] = await db
      .update(schema.examinations)
      .set({
        ...(title !== undefined && { title }),
        ...(scheduledDate !== undefined && { scheduledDate }),
        ...(timeSlot !== undefined && { timeSlot }),
        ...(timeZone !== undefined && { timeZone }),
        ...(zoomLink !== undefined && { zoomLink }),
        ...(googleFormUrl !== undefined && { googleFormUrl }),
        updatedAt: new Date(),
      })
      .where(eq(schema.examinations.id, id))
      .returning();

    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;
    const exam = await fetchExam(id);

    const body = await request.json();
    const { status } = body ?? {};
    if (!status || !VALID_STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');

    if (status === 'open') {
      if (exam.type === 'oral' && !exam.zoomLink) {
        throw new ApiError(400, 'Oral examinations require a zoomLink before opening');
      }
      if (exam.type === 'written') {
        const [paper] = await db
          .select({ id: schema.examPapers.id })
          .from(schema.examPapers)
          .where(and(eq(schema.examPapers.examinationId, id), eq(schema.examPapers.status, 'published')))
          .limit(1);
        if (!paper) throw new ApiError(400, 'Written examinations require a published exam paper before opening');
      }
    }

    const [updated] = await db
      .update(schema.examinations)
      .set({ availabilityStatus: status, updatedAt: new Date() })
      .where(eq(schema.examinations.id, id))
      .returning();

    await writeAuditLog({
      db, examinationId: id, actorId: user.sub,
      action: 'examination_status_changed', resourceType: 'examination',
      resourceId: id, payload: { status },
    });
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
