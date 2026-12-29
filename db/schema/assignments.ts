import { sql } from 'drizzle-orm';
import { AnyPgColumn, check, date, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { courses, lessons } from './courses';
import { mutoonBooks } from './programs';
import { users } from './users';

export const weeklyPortionPacks = pgTable(
  'weekly_portion_packs',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    weekNumber: integer('week_number').notNull(),
    title: text('title').notNull(),
    portionLabel: text('portion_label').notNull(),
    publishedAt: date('published_at').notNull(),
    teacherName: text('teacher_name').notNull(),
    photoStorageKey: text('photo_storage_key'),
    arabicTextSlide: text('arabic_text_slide').notNull(),
    englishBookHeading: text('english_book_heading'),
    audioTitle: text('audio_title').notNull(),
    audioStorageKey: text('audio_storage_key'),
    audioDurationSeconds: integer('audio_duration_seconds').notNull(),
    explanationAudioTitle: text('explanation_audio_title'),
    explanationAudioStorageKey: text('explanation_audio_storage_key'),
    explanationAudioUrl: text('explanation_audio_url'),
    explanationAudioDurationSeconds: integer('explanation_audio_duration_seconds'),
    explanationNotes: text('explanation_notes').notNull(),
    bookPageReference: text('book_page_reference'),
    bookPdfStorageKey: text('book_pdf_storage_key'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [index('weekly_portion_packs_batch_week_idx').on(table.batchId, table.weekNumber)],
);

export const assignments = pgTable(
  'assignments',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    lessonId: uuid('lesson_id').references(() => lessons.id),
    weeklyPortionId: uuid('weekly_portion_id').references(() => weeklyPortionPacks.id),
    category: text('category').notNull(),
    source: text('source').notNull().default('teacher_created'),
    cadence: text('cadence').notNull(),
    title: text('title').notNull(),
    portionLabel: text('portion_label').notNull(),
    arabicExcerpt: text('arabic_excerpt').notNull(),
    assignedDate: date('assigned_date').notNull(),
    dayLabel: text('day_label'),
    weekStartDate: date('week_start_date'),
    weekEndDate: date('week_end_date'),
    dueDate: timestamp('due_date', { withTimezone: true }).notNull(),
    weekNumber: integer('week_number').notNull(),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'assignments_category_check',
      sql`category IN ('daily_thathbeet','new_memorization','weekly_thathbeet')`,
    ),
    check('assignments_source_check', sql`source IN ('weekly_portion','teacher_created')`),
    check('assignments_cadence_check', sql`cadence IN ('daily','weekly_once')`),
    index('assignments_batch_assigned_date_idx').on(table.batchId, table.assignedDate),
    index('assignments_batch_category_idx').on(table.batchId, table.category),
    index('assignments_week_batch_idx').on(table.weekNumber, table.batchId),
    index('assignments_weekly_portion_id_idx').on(table.weeklyPortionId),
  ],
);

export const studySchedules = pgTable(
  'study_schedules',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    weeklyThathbeetCourseId: uuid('weekly_thathbeet_course_id').references(() => courses.id),
    weekNumber: integer('week_number').notNull(),
    date: date('date').notNull(),
    dayLabel: text('day_label').notNull(),
    submissionDeadline: text('submission_deadline').notNull(),
    dailyThathbeetPortion: text('daily_thathbeet_portion').notNull(),
    newMemorizationPortion: text('new_memorization_portion').notNull(),
    weeklyThathbeetPortion: text('weekly_thathbeet_portion'),
    shaykhAudioTitle: text('shaykh_audio_title').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [unique('study_schedules_batch_date_unique').on(table.batchId, table.date)],
);
