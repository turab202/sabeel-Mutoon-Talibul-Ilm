import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { writeAuditLog } from '@/lib/exam-helpers';

const VALID_TYPES = ['oral', 'written'] as const;

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const exams = await db
      .select()
      .from(schema.examinations)
      .orderBy(desc(schema.examinations.scheduledDate));

    return ok(exams);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const body = await request.json();
    const { batchId, mutoonId, title, type, scheduledDate, timeSlot, timeZone, zoomLink, googleFormUrl } = body ?? {};

    if (!batchId) throw new ApiError(400, 'batchId is required');
    if (!mutoonId) throw new ApiError(400, 'mutoonId is required');
    if (!title) throw new ApiError(400, 'title is required');
    if (!type || !VALID_TYPES.includes(type)) throw new ApiError(400, 'type must be oral or written');
    if (!scheduledDate) throw new ApiError(400, 'scheduledDate is required');
    if (!timeSlot) throw new ApiError(400, 'timeSlot is required');
    if (!timeZone) throw new ApiError(400, 'timeZone is required');

    const [exam] = await db
      .insert(schema.examinations)
      .values({
        batchId,
        mutoonId,
        title,
        type,
        scheduledDate,
        timeSlot,
        timeZone,
        zoomLink: zoomLink ?? null,
        googleFormUrl: googleFormUrl ?? null,
        availabilityStatus: 'upcoming',
      })
      .returning();

    await writeAuditLog({
      db,
      examinationId: exam.id,
      actorId: user.sub,
      action: 'examination_created',
      resourceType: 'examination',
      resourceId: exam.id,
    });

    return ok(exam, 201);
  } catch (error) {
    return err(error);
  }
}
