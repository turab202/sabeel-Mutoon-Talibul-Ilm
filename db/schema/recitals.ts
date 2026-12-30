import { sql } from 'drizzle-orm';
import { AnyPgColumn, boolean, check, date, numeric, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { studentProfiles, teacherProfiles } from './profiles';

export const recitalGroups = pgTable('recital_groups', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  batchId: uuid('batch_id')
    .references((): AnyPgColumn => batches.id),   // nullable — groups are platform-wide, not per-batch
  name: text('name').notNull(),
  teacherId: uuid('teacher_id').references((): AnyPgColumn => teacherProfiles.id),
  dayOfWeek: text('day_of_week').notNull(),
  timeUtc: text('time_utc').notNull(),
  displaySchedule: text('display_schedule').notNull(),
  timeZone: text('time_zone').notNull(),
  zoomMeetingLink: text('zoom_meeting_link').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
});

export const recitalSessions = pgTable('recital_sessions', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  groupId: uuid('group_id')
    .notNull()
    .references(() => recitalGroups.id),
  batchId: uuid('batch_id')
    .notNull()
    .references((): AnyPgColumn => batches.id),
  date: date('date').notNull(),
  timeLabel: text('time_label').notNull(),
  revisionMaterial: text('revision_material').notNull(),
  zoomLink: text('zoom_link').notNull(),
  instructions: text('instructions'),
  maxRecitalMarks: numeric('max_recital_marks', { precision: 5, scale: 2 })
    .notNull()
    .default('2.5'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
});

export const recitalAttendance = pgTable(
  'recital_attendance',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => recitalSessions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    participationStatus: text('participation_status').notNull().default('absent'),
    recitedFullMatn: boolean('recited_full_matn').notNull().default(false),
    oralExamMark: numeric('oral_exam_mark', { precision: 5, scale: 2 }),
    marksAwarded: numeric('marks_awarded', { precision: 5, scale: 2 }),
    teacherNotes: text('teacher_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    // v3.0: participation is binary — a student either recited or did not.
    // Numeric per-session recital marks are deprecated; eligibility is derived
    // from participation rows (see lib/exam-helpers.ts computeEligibility).
    check(
      'recital_attendance_participation_status_check',
      sql`participation_status IN ('participated','absent')`,
    ),
    unique('recital_attendance_session_student_unique').on(table.sessionId, table.studentId),
  ],
);
