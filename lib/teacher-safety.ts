import { count, inArray } from 'drizzle-orm';
import { db, schema } from '@/lib/db';

export async function getTeacherProtectedRecordCounts(teacherIds: string[]) {
  const counts = new Map(teacherIds.map((id) => [id, 0]));
  if (teacherIds.length === 0) return counts;

  const references = await Promise.all([
    db.select({ id: schema.batches.leadTeacherId, total: count() }).from(schema.batches)
      .where(inArray(schema.batches.leadTeacherId, teacherIds)).groupBy(schema.batches.leadTeacherId),
    db.select({ id: schema.courses.teacherId, total: count() }).from(schema.courses)
      .where(inArray(schema.courses.teacherId, teacherIds)).groupBy(schema.courses.teacherId),
    db.select({ id: schema.examinationSubmissions.gradedBy, total: count() }).from(schema.examinationSubmissions)
      .where(inArray(schema.examinationSubmissions.gradedBy, teacherIds)).groupBy(schema.examinationSubmissions.gradedBy),
    db.select({ id: schema.recitalGroups.teacherId, total: count() }).from(schema.recitalGroups)
      .where(inArray(schema.recitalGroups.teacherId, teacherIds)).groupBy(schema.recitalGroups.teacherId),
    db.select({ id: schema.adminPermissions.userId, total: count() }).from(schema.adminPermissions)
      .where(inArray(schema.adminPermissions.userId, teacherIds)).groupBy(schema.adminPermissions.userId),
    db.select({ id: schema.adminPermissions.grantedBy, total: count() }).from(schema.adminPermissions)
      .where(inArray(schema.adminPermissions.grantedBy, teacherIds)).groupBy(schema.adminPermissions.grantedBy),
    db.select({ id: schema.announcements.authorId, total: count() }).from(schema.announcements)
      .where(inArray(schema.announcements.authorId, teacherIds)).groupBy(schema.announcements.authorId),
    db.select({ id: schema.assignments.createdBy, total: count() }).from(schema.assignments)
      .where(inArray(schema.assignments.createdBy, teacherIds)).groupBy(schema.assignments.createdBy),
    db.select({ id: schema.auditLogs.actorId, total: count() }).from(schema.auditLogs)
      .where(inArray(schema.auditLogs.actorId, teacherIds)).groupBy(schema.auditLogs.actorId),
    db.select({ id: schema.examAuditLogs.actorId, total: count() }).from(schema.examAuditLogs)
      .where(inArray(schema.examAuditLogs.actorId, teacherIds)).groupBy(schema.examAuditLogs.actorId),
    db.select({ id: schema.examEligibility.grantedBy, total: count() }).from(schema.examEligibility)
      .where(inArray(schema.examEligibility.grantedBy, teacherIds)).groupBy(schema.examEligibility.grantedBy),
    db.select({ id: schema.examPapers.createdBy, total: count() }).from(schema.examPapers)
      .where(inArray(schema.examPapers.createdBy, teacherIds)).groupBy(schema.examPapers.createdBy),
    db.select({ id: schema.platformSettings.updatedBy, total: count() }).from(schema.platformSettings)
      .where(inArray(schema.platformSettings.updatedBy, teacherIds)).groupBy(schema.platformSettings.updatedBy),
    db.select({ id: schema.registrationApplications.reviewedBy, total: count() }).from(schema.registrationApplications)
      .where(inArray(schema.registrationApplications.reviewedBy, teacherIds)).groupBy(schema.registrationApplications.reviewedBy),
    db.select({ id: schema.registrationApplications.userId, total: count() }).from(schema.registrationApplications)
      .where(inArray(schema.registrationApplications.userId, teacherIds)).groupBy(schema.registrationApplications.userId),
    db.select({ id: schema.registrationForms.createdBy, total: count() }).from(schema.registrationForms)
      .where(inArray(schema.registrationForms.createdBy, teacherIds)).groupBy(schema.registrationForms.createdBy),
    db.select({ id: schema.studentResultRecords.publishedBy, total: count() }).from(schema.studentResultRecords)
      .where(inArray(schema.studentResultRecords.publishedBy, teacherIds)).groupBy(schema.studentResultRecords.publishedBy),
    db.select({ id: schema.studentProfiles.id, total: count() }).from(schema.studentProfiles)
      .where(inArray(schema.studentProfiles.id, teacherIds)).groupBy(schema.studentProfiles.id),
  ]);

  for (const rows of references) {
    for (const row of rows) {
      if (row.id) counts.set(row.id, (counts.get(row.id) ?? 0) + Number(row.total));
    }
  }
  return counts;
}
