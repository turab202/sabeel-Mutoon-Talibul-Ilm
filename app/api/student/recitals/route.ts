import { and, asc, eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'student');
    if (!user.batchId) throw new ApiError(400, 'No batch assigned');

    const [profile] = await db
      .select({ recitalGroupId: schema.studentProfiles.recitalGroupId })
      .from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.id, user.sub))
      .limit(1);

    // Students without a recital group simply have no sessions to show.
    if (!profile?.recitalGroupId) return ok([]);

    const rows = await db
      .select({
        sessionId: schema.recitalSessions.id,
        date: schema.recitalSessions.date,
        timeLabel: schema.recitalSessions.timeLabel,
        revisionMaterial: schema.recitalSessions.revisionMaterial,
        zoomLink: schema.recitalSessions.zoomLink,
        instructions: schema.recitalSessions.instructions,
        participationStatus: schema.recitalAttendance.participationStatus,
        // Group info needed for live countdown
        timeUtc: schema.recitalGroups.timeUtc,
        groupTimeZone: schema.recitalGroups.timeZone,
        dayOfWeek: schema.recitalGroups.dayOfWeek,
      })
      .from(schema.recitalSessions)
      .innerJoin(
        schema.recitalGroups,
        eq(schema.recitalSessions.groupId, schema.recitalGroups.id),
      )
      .leftJoin(
        schema.recitalAttendance,
        and(
          eq(schema.recitalAttendance.sessionId, schema.recitalSessions.id),
          eq(schema.recitalAttendance.studentId, user.sub),
        ),
      )
      .where(
        and(
          eq(schema.recitalSessions.groupId, profile.recitalGroupId),
          eq(schema.recitalSessions.batchId, user.batchId),
        ),
      )
      .orderBy(asc(schema.recitalSessions.date));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}
