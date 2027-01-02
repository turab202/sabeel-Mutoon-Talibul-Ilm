import { eq, count } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { deleteFile } from '@/lib/storage';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    const { id } = await params;

    const [batch] = await db.select().from(schema.batches).where(eq(schema.batches.id, id)).limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    const [scoringConfig] = await db
      .select()
      .from(schema.batchScoringConfigs)
      .where(eq(schema.batchScoringConfigs.batchId, id))
      .limit(1);

    return ok({ ...batch, scoringConfig: scoringConfig ?? null });
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { programId, code, name, arabicName, level, startDate, timeZone, status,
      leadTeacherId, currentMutoonId, weeklyThathbeetOverride, weeklyThathbeetNote,
      studyDays, summary, audienceRestriction, registrationDeadline,
      supervisors, curriculumTexts, recitalSlotOptions, bannerImageUrl, registrationOpen } = body ?? {};

    // If the caller is explicitly clearing the banner (bannerImageUrl === null),
    // delete the existing storage object before zeroing the DB column so we
    // don't leave orphaned files in Supabase storage.
    if (bannerImageUrl === null) {
      const [current] = await db
        .select({ bannerImageUrl: schema.batches.bannerImageUrl })
        .from(schema.batches)
        .where(eq(schema.batches.id, id))
        .limit(1);
      if (current?.bannerImageUrl) {
        const parts = current.bannerImageUrl.split('/batch-banners/');
        if (parts.length === 2) {
          await deleteFile('batch-banners', parts[1]);
        }
      }
    }

    const [updated] = await db
      .update(schema.batches)
      .set({
        ...(programId !== undefined && { programId }),
        ...(code !== undefined && { code }),
        ...(name !== undefined && { name }),
        ...(arabicName !== undefined && { arabicName }),
        ...(level !== undefined && { level }),
        ...(startDate !== undefined && { startDate }),
        ...(timeZone !== undefined && { timeZone }),
        ...(status !== undefined && { status }),
        ...(leadTeacherId !== undefined && { leadTeacherId }),
        ...(currentMutoonId !== undefined && { currentMutoonId }),
        ...(weeklyThathbeetOverride !== undefined && { weeklyThathbeetOverride }),
        ...(weeklyThathbeetNote !== undefined && { weeklyThathbeetNote }),
        ...(studyDays !== undefined && { studyDays }),
        ...(summary !== undefined && { summary }),
        ...(audienceRestriction !== undefined && { audienceRestriction }),
        ...(registrationDeadline !== undefined && { registrationDeadline }),
        ...(supervisors !== undefined && { supervisors }),
        ...(curriculumTexts !== undefined && { curriculumTexts }),
        ...(recitalSlotOptions !== undefined && { recitalSlotOptions }),
        ...(bannerImageUrl !== undefined && { bannerImageUrl }),
        ...(registrationOpen !== undefined && { registrationOpen }),
        updatedAt: new Date(),
      })
      .where(eq(schema.batches.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Batch not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const body = await request.json();
    const { status, registration_open, registration_opens_at, registration_closes_at } = body ?? {};

    // Build the update patch — only include fields the caller sent
    const patch: Record<string, unknown> = { updatedAt: new Date() };

    if (status !== undefined) {
      if (!['active', 'enrolling', 'completed', 'archived'].includes(status)) {
        throw new ApiError(400, 'status must be active, enrolling, completed, or archived');
      }
      patch.status = status;
    }
    if (registration_open !== undefined) patch.registrationOpen = Boolean(registration_open);
    if (registration_opens_at !== undefined) {
      patch.registrationOpensAt = registration_opens_at ? String(registration_opens_at).slice(0, 10) : null;
    }
    if (registration_closes_at !== undefined) {
      patch.registrationClosesAt = registration_closes_at ? String(registration_closes_at).slice(0, 10) : null;
    }

    const [updated] = await db
      .update(schema.batches)
      .set(patch)
      .where(eq(schema.batches.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Batch not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}

/**
 * DELETE /api/admin/batches/:id
 *
 * Permanently deletes a batch only when it has no dependent records that
 * would cause data loss. Returns 409 with a reason when deletion is unsafe,
 * so the client can offer archiving instead.
 */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');
    const { id } = await params;

    const [batch] = await db
      .select()
      .from(schema.batches)
      .where(eq(schema.batches.id, id))
      .limit(1);
    if (!batch) throw new ApiError(404, 'Batch not found');

    // Check all tables that reference this batch
    const [[students], [submissions], [results], [weeklyResults], [recitalGroups], [recitalSessions], [courses], [examinations], [examSessions], [weeklyPortions], [assignments], [schedules]] =
      await Promise.all([
        db.select({ n: count() }).from(schema.studentProfiles).where(eq(schema.studentProfiles.batchId, id)),
        db.select({ n: count() }).from(schema.audioSubmissions).where(eq(schema.audioSubmissions.batchId, id)),
        db.select({ n: count() }).from(schema.studentResultRecords).where(eq(schema.studentResultRecords.batchId, id)),
        db.select({ n: count() }).from(schema.weeklyResultRecords).where(eq(schema.weeklyResultRecords.batchId, id)),
        db.select({ n: count() }).from(schema.recitalGroups).where(eq(schema.recitalGroups.batchId, id)),
        db.select({ n: count() }).from(schema.recitalSessions).where(eq(schema.recitalSessions.batchId, id)),
        db.select({ n: count() }).from(schema.courses).where(eq(schema.courses.batchId, id)),
        db.select({ n: count() }).from(schema.examinations).where(eq(schema.examinations.batchId, id)),
        db.select({ n: count() }).from(schema.examSessions).where(eq(schema.examSessions.batchId, id)),
        db.select({ n: count() }).from(schema.weeklyPortionPacks).where(eq(schema.weeklyPortionPacks.batchId, id)),
        db.select({ n: count() }).from(schema.assignments).where(eq(schema.assignments.batchId, id)),
        db.select({ n: count() }).from(schema.studySchedules).where(eq(schema.studySchedules.batchId, id)),
      ]);

    const protectedCounts = [
      { label: 'enrolled students', n: Number(students.n) },
      { label: 'audio submissions', n: Number(submissions.n) },
      { label: 'result records', n: Number(results.n) },
      { label: 'weekly results', n: Number(weeklyResults.n) },
      { label: 'recital groups', n: Number(recitalGroups.n) },
      { label: 'recital sessions', n: Number(recitalSessions.n) },
      { label: 'courses', n: Number(courses.n) },
      { label: 'examinations', n: Number(examinations.n) },
      { label: 'exam sessions', n: Number(examSessions.n) },
      { label: 'weekly portions', n: Number(weeklyPortions.n) },
      { label: 'assignments', n: Number(assignments.n) },
      { label: 'study schedules', n: Number(schedules.n) },
    ].filter((c) => c.n > 0);

    if (protectedCounts.length > 0) {
      const summary = protectedCounts.map((c) => `${c.n} ${c.label}`).join(', ');
      // Auto-archive so the batch is immediately hidden from the public site
      await db
        .update(schema.batches)
        .set({ status: 'archived', registrationOpen: false, updatedAt: new Date() })
        .where(eq(schema.batches.id, id));
      return err(
        new ApiError(
          409,
          `Cannot permanently delete this batch because it has ${summary}. It has been archived and is no longer visible on the public site.`,
        ),
      );
    }

    // Safe to delete — remove banner from storage first
    if (batch.bannerImageUrl) {
      const parts = batch.bannerImageUrl.split('/batch-banners/');
      if (parts.length === 2) {
        await deleteFile('batch-banners', parts[1]).catch(() => { /* non-fatal */ });
      }
    }

    await db.delete(schema.batches).where(eq(schema.batches.id, id));
    return ok({ deleted: true });
  } catch (error) {
    return err(error);
  }
}
