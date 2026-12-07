import { sql } from 'drizzle-orm';
import { AnyPgColumn, boolean, check, date, integer, numeric, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { courses } from './courses';
import { studentProfiles } from './profiles';
import { users } from './users';

export const studentResultRecords = pgTable(
  'student_result_records',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    mutoonTitle: text('mutoon_title').notNull(),
    resultType: text('result_type').notNull(),
    status: text('status').notNull().default('draft'),
    thathbeetMarks: numeric('thathbeet_marks', { precision: 5, scale: 2 }),
    newMemorizationMarks: numeric('new_memorization_marks', { precision: 5, scale: 2 }),
    liveRecitalMarks: numeric('live_recital_marks', { precision: 5, scale: 2 }),
    liveRecitalSessionsAttended: integer('live_recital_sessions_attended'),
    weeklyThathbeetMarks: numeric('weekly_thathbeet_marks', { precision: 5, scale: 2 }),
    writtenExamMarks: numeric('written_exam_marks', { precision: 5, scale: 2 }),
    oralExamMarks: numeric('oral_exam_marks', { precision: 5, scale: 2 }),
    totalMarks: numeric('total_marks', { precision: 6, scale: 2 }).notNull(),
    maxTotalMarks: numeric('max_total_marks', { precision: 6, scale: 2 }).notNull(),
    combinedExamScore: numeric('combined_exam_score', { precision: 5, scale: 2 }),
    maxCombinedExamScore: numeric('max_combined_exam_score', { precision: 5, scale: 2 }).notNull(),
    examPercentage: integer('exam_percentage'),
    examPassStatus: text('exam_pass_status').notNull().default('not_applicable'),
    publishedAt: date('published_at'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
    publishedBy: uuid('published_by').references(() => users.id),
    teacherRemarks: text('teacher_remarks'),
  },
  (table) => [
    check(
      'student_result_records_result_type_check',
      sql`result_type IN ('weekly_result','assessment_result','final_result')`,
    ),
    check('student_result_records_status_check', sql`status IN ('draft','published')`),
    check(
      'student_result_records_exam_pass_status_check',
      sql`exam_pass_status IN ('pass','fail','not_applicable')`,
    ),
  ],
);

export const weeklyResultRecords = pgTable(
  'weekly_result_records',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    mutoonTitle: text('mutoon_title').notNull(),
    weekNumber: integer('week_number').notNull(),
    weekLabel: text('week_label').notNull(),
    status: text('status').notNull().default('draft'),
    dailyThathbeetScore: numeric('daily_thathbeet_score', { precision: 5, scale: 2 })
      .notNull()
      .default('0'),
    dailyThathbeetMax: numeric('daily_thathbeet_max', { precision: 5, scale: 2 }).notNull(),
    newMemorizationScore: numeric('new_memorization_score', { precision: 5, scale: 2 })
      .notNull()
      .default('0'),
    newMemorizationMax: numeric('new_memorization_max', { precision: 5, scale: 2 }).notNull(),
    weeklyThathbeetScore: numeric('weekly_thathbeet_score', { precision: 5, scale: 2 }),
    weeklyThathbeetMax: numeric('weekly_thathbeet_max', { precision: 5, scale: 2 }),
    liveRecitalScore: numeric('live_recital_score', { precision: 5, scale: 2 })
      .notNull()
      .default('0'),
    liveRecitalMax: numeric('live_recital_max', { precision: 5, scale: 2 }).notNull(),
    recitalAttended: boolean('recital_attended').notNull().default(false),
    weeklyTotal: numeric('weekly_total', { precision: 6, scale: 2 }).notNull(),
    weeklyMax: numeric('weekly_max', { precision: 6, scale: 2 }).notNull(),
    teacherFeedback: text('teacher_feedback').notNull().default(''),
    publishedAt: date('published_at'),
  },
  (table) => [
    check('weekly_result_records_status_check', sql`status IN ('draft','published')`),
    unique('weekly_result_records_student_course_week_unique').on(
      table.studentId,
      table.courseId,
      table.weekNumber,
    ),
  ],
);
