import { desc } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    const batches = await db.select().from(schema.batches).orderBy(desc(schema.batches.createdAt));
    return ok(batches);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) throw new ApiError(403, 'Forbidden');

    const body = await request.json();
    const { programId, code, name, arabicName, level, startDate, timeZone, status,
      leadTeacherId, currentMutoonId, weeklyThathbeetOverride, weeklyThathbeetNote,
      studyDays, summary, audienceRestriction, registrationDeadline,
      supervisors, curriculumTexts, recitalSlotOptions } = body ?? {};

    if (!programId || !code || !name || !arabicName || !level || !startDate || !timeZone || !status || !summary) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [batch] = await db
      .insert(schema.batches)
      .values({
        programId, code, name, arabicName, level, startDate, timeZone, status,
        leadTeacherId: leadTeacherId ?? null, currentMutoonId: currentMutoonId ?? null,
        weeklyThathbeetOverride: weeklyThathbeetOverride ?? 'inherit',
        weeklyThathbeetNote: weeklyThathbeetNote ?? null,
        studyDays: studyDays ?? [],
        summary, audienceRestriction: audienceRestriction ?? null,
        registrationDeadline: registrationDeadline ?? null,
        supervisors: supervisors ?? null,
        curriculumTexts: curriculumTexts ?? [],
        recitalSlotOptions: recitalSlotOptions ?? null,
      })
      .returning();

    // Create default scoring config
    await db.insert(schema.batchScoringConfigs).values({ batchId: batch.id });

    return ok(batch, 201);
  } catch (error) {
    return err(error);
  }
}
