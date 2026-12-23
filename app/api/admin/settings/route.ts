import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');

    // Singleton row — always read live from the DB, never cached.
    // Auto-create with defaults if missing (e.g. first run after migration).
    let [row] = await db
      .select()
      .from(schema.platformSettings)
      .where(eq(schema.platformSettings.id, 1))
      .limit(1);

    if (!row) {
      [row] = await db
        .insert(schema.platformSettings)
        .values({ id: 1, programName: 'Sabeelun Najaah — Mutoon Talibul Ilm' })
        .onConflictDoNothing()
        .returning();
      // If another request inserted it concurrently, read again
      if (!row) {
        [row] = await db
          .select()
          .from(schema.platformSettings)
          .where(eq(schema.platformSettings.id, 1))
          .limit(1);
      }
    }

    if (!row) throw new ApiError(500, 'Failed to initialise platform settings');
    return ok(row);
  } catch (error) {
    return err(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_platform_settings'))) {
      throw new ApiError(403, 'Forbidden');
    }

    const body = await request.json();
    const { programName, weeklyThathbeetDefaultEnabled, defaultExamPassPercentage,
      defaultMaxRecitalSessions, allowStudentAudioUpload, requirePrivacyAcknowledgment,
      storageCleanupThresholdPercent } = body ?? {};

    const [updated] = await db
      .update(schema.platformSettings)
      .set({
        ...(programName !== undefined && { programName }),
        ...(weeklyThathbeetDefaultEnabled !== undefined && { weeklyThathbeetDefaultEnabled }),
        ...(defaultExamPassPercentage !== undefined && { defaultExamPassPercentage: parseInt(defaultExamPassPercentage) }),
        ...(defaultMaxRecitalSessions !== undefined && { defaultMaxRecitalSessions: parseInt(defaultMaxRecitalSessions) }),
        ...(allowStudentAudioUpload !== undefined && { allowStudentAudioUpload }),
        ...(requirePrivacyAcknowledgment !== undefined && { requirePrivacyAcknowledgment }),
        ...(storageCleanupThresholdPercent !== undefined && { storageCleanupThresholdPercent: parseInt(storageCleanupThresholdPercent) }),
        updatedBy: user.sub,
        updatedAt: new Date(),
      })
      .where(eq(schema.platformSettings.id, 1))
      .returning();

    if (!updated) throw new ApiError(500, 'Platform settings row is missing');
    return ok(updated);
  } catch (error) {
    return err(error);
  }
}
