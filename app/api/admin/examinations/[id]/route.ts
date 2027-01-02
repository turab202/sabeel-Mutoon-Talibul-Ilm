import { and, eq, inArray } from 'drizzle-orm';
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
    const { title, scheduledDate, timeSlot, timeZone, zoomLink } = body ?? {};

    const [updated] = await db
      .update(schema.examinations)
      .set({
        ...(title !== undefined && { title }),
        ...(scheduledDate !== undefined && { scheduledDate }),
        ...(timeSlot !== undefined && { timeSlot }),
        ...(timeZone !== undefined && { timeZone }),
        ...(zoomLink !== undefined && { zoomLink }),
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

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    await db.transaction(async (tx) => {
      const [exam] = await tx
        .select({ id: schema.examinations.id })
        .from(schema.examinations)
        .where(eq(schema.examinations.id, id))
        .limit(1);
      if (!exam) throw new ApiError(404, 'Examination not found');

      const sessions = await tx
        .select({ id: schema.examSessions.id })
        .from(schema.examSessions)
        .where(eq(schema.examSessions.examinationId, id));
      const sessionIds = sessions.map((session) => session.id);
      if (sessionIds.length > 0) {
        await tx
          .delete(schema.examAnswers)
          .where(inArray(schema.examAnswers.sessionId, sessionIds));
      }

      await tx
        .delete(schema.examSessions)
        .where(eq(schema.examSessions.examinationId, id));
      await tx
        .delete(schema.examinationSubmissions)
        .where(eq(schema.examinationSubmissions.examinationId, id));
      await tx
        .delete(schema.examEligibility)
        .where(eq(schema.examEligibility.examinationId, id));
      await tx
        .delete(schema.examPapers)
        .where(eq(schema.examPapers.examinationId, id));
      await tx
        .update(schema.examAuditLogs)
        .set({ examinationId: null })
        .where(eq(schema.examAuditLogs.examinationId, id));
      await tx.delete(schema.examinations).where(eq(schema.examinations.id, id));

      await tx.insert(schema.examAuditLogs).values({
        examinationId: null,
        actorId: user.sub,
        action: 'examination_deleted',
        resourceType: 'examination',
        resourceId: id,
        payload: { deletedSessions: sessions.length },
      });
    });

    return ok({ deleted: true, id });
  } catch (error) {
    return err(error);
  }
}
