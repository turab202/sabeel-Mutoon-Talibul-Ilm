import { and, desc, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];
    if (ids.length === 0) return ok([]);

    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');
    const statusFilter = searchParams.get('status');
    const batchIds = batchIdFilter ? (ids.includes(batchIdFilter) ? [batchIdFilter] : []) : ids;
    if (batchIds.length === 0) return ok([]);

    const rows = await db
      .select()
      .from(schema.studentResultRecords)
      .where(
        and(
          inArray(schema.studentResultRecords.batchId, batchIds),
          statusFilter ? eq(schema.studentResultRecords.status, statusFilter) : undefined,
        ),
      )
      .orderBy(desc(schema.studentResultRecords.updatedAt));

    return ok(rows);
  } catch (error) {
    return err(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'teacher');
    const ids = user.teacherBatchIds ?? [];

    const body = await request.json();
    const { studentId, batchId, courseId, mutoonTitle, resultType,
      thathbeetMarks, newMemorizationMarks, liveRecitalMarks, liveRecitalSessionsAttended,
      weeklyThathbeetMarks, writtenExamMarks, oralExamMarks,
      totalMarks, maxTotalMarks, combinedExamScore, maxCombinedExamScore,
      examPercentage, examPassStatus, teacherRemarks } = body ?? {};

    if (!ids.includes(batchId)) throw new ApiError(403, 'Batch not in your assignments');
    if (!studentId || !courseId || !mutoonTitle || !resultType || totalMarks === undefined || !maxTotalMarks || !maxCombinedExamScore) {
      throw new ApiError(400, 'Missing required fields');
    }

    const [row] = await db
      .insert(schema.studentResultRecords)
      .values({
        studentId, batchId, courseId, mutoonTitle, resultType,
        thathbeetMarks: thathbeetMarks ?? null,
        newMemorizationMarks: newMemorizationMarks ?? null,
        liveRecitalMarks: liveRecitalMarks ?? null,
        liveRecitalSessionsAttended: liveRecitalSessionsAttended ?? null,
        weeklyThathbeetMarks: weeklyThathbeetMarks ?? null,
        writtenExamMarks: writtenExamMarks ?? null,
        oralExamMarks: oralExamMarks ?? null,
        totalMarks: String(totalMarks), maxTotalMarks: String(maxTotalMarks),
        combinedExamScore: combinedExamScore ? String(combinedExamScore) : null,
        maxCombinedExamScore: String(maxCombinedExamScore),
        examPercentage: examPercentage ?? null,
        examPassStatus: examPassStatus ?? 'not_applicable',
        teacherRemarks: teacherRemarks ?? null,
        status: 'draft',
      })
      .returning();

    return ok(row, 201);
  } catch (error) {
    return err(error);
  }
}
