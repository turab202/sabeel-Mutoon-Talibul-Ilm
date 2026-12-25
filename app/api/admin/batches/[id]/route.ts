import { eq } from 'drizzle-orm';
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
      supervisors, curriculumTexts, recitalSlotOptions, bannerImageUrl } = body ?? {};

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
    const { status } = body ?? {};

    if (!['active', 'enrolling', 'completed'].includes(status)) {
      throw new ApiError(400, 'status must be active, enrolling, or completed');
    }

    const [updated] = await db
      .update(schema.batches)
      .set({ status, updatedAt: new Date() })
      .where(eq(schema.batches.id, id))
      .returning();

    if (!updated) throw new ApiError(404, 'Batch not found');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
