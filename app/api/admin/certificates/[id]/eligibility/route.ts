import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import type { ApiEligibilityConfig } from '@/types/api';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_curriculum'))) throw new ApiError(403, 'Forbidden');

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const batchIdFilter = searchParams.get('batchId');

    const [template] = await db
      .select()
      .from(schema.certificateTemplates)
      .where(eq(schema.certificateTemplates.id, id))
      .limit(1);

    if (!template) throw new ApiError(404, 'Template not found');

    const config = (template.eligibilityConfig ?? {}) as ApiEligibilityConfig;

    // Fetch students
    const studentConditions = [];
    if (batchIdFilter) studentConditions.push(eq(schema.studentProfiles.batchId, batchIdFilter));

    const students = await db
      .select({
        id: schema.studentProfiles.id,
        batchId: schema.studentProfiles.batchId,
        fullName: schema.users.fullName,
        email: schema.users.email,
      })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .where(studentConditions.length > 0 ? and(...studentConditions) : undefined);

    if (students.length === 0) return ok([]);

    const studentIds = students.map((s) => s.id);
    const batchIds = [...new Set(students.map((s) => s.batchId))];

    // Fetch batches for names
    const batchRows = await db
      .select({ id: schema.batches.id, code: schema.batches.code, name: schema.batches.name })
      .from(schema.batches)
      .where(inArray(schema.batches.id, batchIds));
    const batchMap = Object.fromEntries(batchRows.map((b) => [b.id, b]));

    const completedMutoonRows = config.requiredMutoonIds?.length
      ? await db
          .select({
            batchId: schema.batchCompletedMutoon.batchId,
            mutoonId: schema.batchCompletedMutoon.mutoonId,
          })
          .from(schema.batchCompletedMutoon)
          .where(
            and(
              inArray(schema.batchCompletedMutoon.batchId, batchIds),
              inArray(schema.batchCompletedMutoon.mutoonId, config.requiredMutoonIds),
            ),
          )
      : [];
    const completedMutoonByBatch = new Map<string, Set<string>>();
    for (const row of completedMutoonRows) {
      if (!completedMutoonByBatch.has(row.batchId)) {
        completedMutoonByBatch.set(row.batchId, new Set());
      }
      completedMutoonByBatch.get(row.batchId)!.add(row.mutoonId);
    }

    // Fetch published final results for eligibility check
    const resultConditions = [
      inArray(schema.studentResultRecords.studentId, studentIds),
      eq(schema.studentResultRecords.status, 'published'),
    ];
    if (config.requireResultType) {
      resultConditions.push(eq(schema.studentResultRecords.resultType, config.requireResultType));
    }
    const results = await db
      .select({
        studentId: schema.studentResultRecords.studentId,
        examPassStatus: schema.studentResultRecords.examPassStatus,
        examPercentage: schema.studentResultRecords.examPercentage,
        resultType: schema.studentResultRecords.resultType,
      })
      .from(schema.studentResultRecords)
      .where(and(...resultConditions));

    const resultsByStudent = new Map<string, typeof results>();
    for (const r of results) {
      if (!resultsByStudent.has(r.studentId)) resultsByStudent.set(r.studentId, []);
      resultsByStudent.get(r.studentId)!.push(r);
    }

    // Fetch existing issued certificates for this template
    const existing = await db
      .select({ studentId: schema.issuedCertificates.studentId, id: schema.issuedCertificates.id })
      .from(schema.issuedCertificates)
      .where(
        and(
          eq(schema.issuedCertificates.templateId, id),
          inArray(schema.issuedCertificates.studentId, studentIds),
        ),
      );
    const existingMap = new Map(existing.map((e) => [e.studentId, e.id]));

    const eligibilityList = students.map((student) => {
      const studentResults = resultsByStudent.get(student.id) ?? [];
      const batch = batchMap[student.batchId];
      let isEligible = true;
      let reason = 'Eligible';

      if (config.requiredMutoonIds?.length) {
        const completed = completedMutoonByBatch.get(student.batchId) ?? new Set<string>();
        const missingCount = config.requiredMutoonIds.filter((mutoonId) => !completed.has(mutoonId)).length;
        if (missingCount > 0) {
          isEligible = false;
          reason = `${missingCount} required Mutoon not completed by the batch`;
        }
      }

      if (isEligible && (config.requireExamPass || config.minExamPercentage)) {
        if (studentResults.length === 0) {
          isEligible = false;
          reason = 'No published result record found';
        } else {
          const best = studentResults.reduce((prev, curr) =>
            (curr.examPercentage ?? 0) > (prev.examPercentage ?? 0) ? curr : prev,
          );
          const pct = best.examPercentage ?? 0;
          const threshold = config.minExamPercentage ?? 70;
          if (config.requireExamPass && best.examPassStatus !== 'pass') {
            isEligible = false;
            reason = `Exam not passed (${pct}% — threshold ${threshold}%)`;
          } else if (pct < threshold) {
            isEligible = false;
            reason = `Exam percentage ${pct}% below threshold ${threshold}%`;
          } else {
            reason = `Exam passed (${pct}%)`;
          }
        }
      }

      return {
        studentId: student.id,
        studentName: student.fullName,
        studentEmail: student.email,
        batchId: student.batchId,
        batchCode: batch?.code ?? '',
        batchName: batch?.name ?? '',
        isEligible,
        reason,
        existingCertificateId: existingMap.get(student.id) ?? null,
      };
    });

    return ok(eligibilityList);
  } catch (error) {
    return err(error);
  }
}
