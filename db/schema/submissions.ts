import { sql } from 'drizzle-orm';
import { AnyPgColumn, check, date, index, integer, numeric, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { assignments } from './assignments';
import { batches } from './batches';
import { studentProfiles } from './profiles';

export const audioSubmissions = pgTable(
  'audio_submissions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    assignmentId: uuid('assignment_id')
      .notNull()
      .references(() => assignments.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    category: text('category').notNull(),
    mutoonTitle: text('mutoon_title').notNull(),
    portionLabel: text('portion_label').notNull(),
    status: text('status').notNull().default('not_submitted'),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    assignedDate: date('assigned_date'),
    submissionDate: date('submission_date'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    recordingSource: text('recording_source').notNull().default('none'),
    audioStorageKey: text('audio_storage_key'),
    audioDeletedAt: timestamp('audio_deleted_at', { withTimezone: true }),
    attemptNumber: integer('attempt_number').notNull().default(1),
    mark: numeric('mark', { precision: 3, scale: 1 }).notNull().default('0'),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'audio_submissions_category_check',
      sql`category IN ('daily_thathbeet','new_memorization','weekly_thathbeet')`,
    ),
    check('audio_submissions_status_check', sql`status IN ('not_submitted','submitted')`),
    check(
      'audio_submissions_recording_source_check',
      sql`recording_source IN ('browser_mic','audio_upload','none')`,
    ),
    index('audio_submissions_student_id_idx').on(table.studentId),
    index('audio_submissions_batch_assigned_date_idx').on(table.batchId, table.assignedDate),
    index('audio_submissions_batch_category_submission_date_idx').on(
      table.batchId,
      table.category,
      table.submissionDate,
    ),
    index('audio_submissions_submitted_at_idx').on(table.submittedAt),
    index('audio_submissions_audio_storage_key_idx')
      .on(table.audioStorageKey)
      .where(sql`audio_storage_key IS NOT NULL`),
    unique('audio_submissions_student_assignment_uniq').on(table.studentId, table.assignmentId),
  ],
);
