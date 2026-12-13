import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ studentId: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const { studentId } = await params;

    const assigned = await db
      .select({ batchId: schema.teacherBatchAssignments.batchId })
      .from(schema.teacherBatchAssignments)
      .where(eq(schema.teacherBatchAssignments.teacherId, user.sub));
    const batchIds = [...new Set(assigned.map((row) => row.batchId))];
    if (batchIds.length === 0) throw new ApiError(403, 'No batches assigned');

    const [profile] = await db
      .select({
        id: schema.studentProfiles.id,
        fullName: schema.users.fullName,
        email: schema.users.email,
        batchId: schema.studentProfiles.batchId,
        batchCode: schema.batches.code,
        batchName: schema.batches.name,
        timeZone: schema.studentProfiles.timeZone,
        status: schema.studentProfiles.status,
        enrolledAt: schema.studentProfiles.enrolledAt,
        completedAssignments: schema.studentProfiles.completedAssignments,
        totalAssigned: schema.studentProfiles.totalAssigned,
        dailyThathbeetStreak: schema.studentProfiles.dailyThathbeetStreak,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .innerJoin(schema.batches, eq(schema.studentProfiles.batchId, schema.batches.id))
      .where(
        and(
          eq(schema.studentProfiles.id, studentId),
          inArray(schema.studentProfiles.batchId, batchIds),
        ),
      )
      .limit(1);

    if (!profile) throw new ApiError(404, 'Student not found in an assigned batch');

    const [submissionStats] = await db
      .select({
        submitted: sql<number>`count(*) filter (where ${schema.audioSubmissions.status} = 'submitted')::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(schema.audioSubmissions)
      .where(eq(schema.audioSubmissions.studentId, studentId));

    const submissions = await db
      .select({
        id: schema.audioSubmissions.id,
        category: schema.audioSubmissions.category,
        mutoonTitle: schema.audioSubmissions.mutoonTitle,
        portionLabel: schema.audioSubmissions.portionLabel,
        status: schema.audioSubmissions.status,
        submittedAt: schema.audioSubmissions.submittedAt,
        submissionDate: schema.audioSubmissions.submissionDate,
        attemptNumber: schema.audioSubmissions.attemptNumber,
      })
      .from(schema.audioSubmissions)
      .where(eq(schema.audioSubmissions.studentId, studentId))
      .orderBy(desc(schema.audioSubmissions.submittedAt))
      .limit(30);

    const weeklyHistory = await db
      .select({
        id: schema.weeklyResultRecords.id,
        weekNumber: schema.weeklyResultRecords.weekNumber,
        weekLabel: schema.weeklyResultRecords.weekLabel,
        status: schema.weeklyResultRecords.status,
        dailyThathbeetScore: schema.weeklyResultRecords.dailyThathbeetScore,
        dailyThathbeetMax: schema.weeklyResultRecords.dailyThathbeetMax,
        newMemorizationScore: schema.weeklyResultRecords.newMemorizationScore,
        newMemorizationMax: schema.weeklyResultRecords.newMemorizationMax,
        liveRecitalScore: schema.weeklyResultRecords.liveRecitalScore,
        liveRecitalMax: schema.weeklyResultRecords.liveRecitalMax,
        weeklyThathbeetScore: schema.weeklyResultRecords.weeklyThathbeetScore,
        weeklyThathbeetMax: schema.weeklyResultRecords.weeklyThathbeetMax,
        weeklyTotal: schema.weeklyResultRecords.weeklyTotal,
        weeklyMax: schema.weeklyResultRecords.weeklyMax,
        recitalAttended: schema.weeklyResultRecords.recitalAttended,
        teacherFeedback: schema.weeklyResultRecords.teacherFeedback,
        publishedAt: schema.weeklyResultRecords.publishedAt,
      })
      .from(schema.weeklyResultRecords)
      .where(eq(schema.weeklyResultRecords.studentId, studentId))
      .orderBy(desc(schema.weeklyResultRecords.weekNumber))
      .limit(20);

    const recitalHistory = await db
      .select({
        sessionId: schema.recitalAttendance.sessionId,
        date: schema.recitalSessions.date,
        revisionMaterial: schema.recitalSessions.revisionMaterial,
        participationStatus: schema.recitalAttendance.participationStatus,
        marksAwarded: schema.recitalAttendance.marksAwarded,
        teacherNotes: schema.recitalAttendance.teacherNotes,
      })
      .from(schema.recitalAttendance)
      .innerJoin(schema.recitalSessions, eq(schema.recitalAttendance.sessionId, schema.recitalSessions.id))
      .where(eq(schema.recitalAttendance.studentId, studentId))
      .orderBy(desc(schema.recitalSessions.date))
      .limit(20);

    const progressPercentage = profile.totalAssigned > 0
      ? Math.round((profile.completedAssignments / profile.totalAssigned) * 100)
      : 0;

    return ok({
      student: { ...profile, progressPercentage },
      metrics: {
        submitted: submissionStats?.submitted ?? 0,
        totalSubmissions: submissionStats?.total ?? 0,
      },
      submissions,
      weeklyHistory,
      recitalHistory,
    });
  } catch (error) {
    return err(error);
  }
}
