import { sql } from 'drizzle-orm';
import { AnyPgColumn, check, date, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { mutoonBooks } from './programs';
import { studentProfiles, teacherProfiles } from './profiles';

export const examinations = pgTable(
  'examinations',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    title: text('title').notNull(),
    type: text('type').notNull(),
    scheduledDate: date('scheduled_date').notNull(),
    timeSlot: text('time_slot').notNull(),
    timeZone: text('time_zone').notNull(),
    zoomLink: text('zoom_link'),
    googleFormUrl: text('google_form_url'),
    availabilityStatus: text('availability_status').notNull().default('upcoming'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check('examinations_type_check', sql`type IN ('oral','written')`),
    check(
      'examinations_availability_status_check',
      sql`availability_status IN ('upcoming','open','completed')`,
    ),
  ],
);

export const examinationSubmissions = pgTable(
  'examination_submissions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    examinationId: uuid('examination_id')
      .notNull()
      .references(() => examinations.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    submissionStatus: text('submission_status').notNull().default('not_started'),
    scoreLabel: text('score_label'),
    teacherFeedback: text('teacher_feedback'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    gradedAt: timestamp('graded_at', { withTimezone: true }),
    gradedBy: uuid('graded_by').references((): AnyPgColumn => teacherProfiles.id),
  },
  (table) => [
    check(
      'examination_submissions_submission_status_check',
      sql`submission_status IN ('not_started','submitted','graded')`,
    ),
    unique('examination_submissions_exam_student_unique').on(
      table.examinationId,
      table.studentId,
    ),
  ],
);
