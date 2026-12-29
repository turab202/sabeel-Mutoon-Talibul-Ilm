import { sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { mutoonBooks } from './programs';
import { studentProfiles, teacherProfiles } from './profiles';

export const courses = pgTable(
  'courses',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    teacherId: uuid('teacher_id').references((): AnyPgColumn => teacherProfiles.id),
    title: text('title').notNull(),
    arabicTitle: text('arabic_title').notNull(),
    status: text('status').notNull(),
    orderIndex: integer('order_index').notNull().default(0),
    isAssigned: boolean('is_assigned').notNull().default(true),
    progressPercent: integer('progress_percent').notNull().default(0),
    completedLessons: integer('completed_lessons').notNull().default(0),
    totalLessons: integer('total_lessons').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check('courses_status_check', sql`status IN ('active','completed','upcoming')`),
    unique('courses_batch_mutoon_unique').on(table.batchId, table.mutoonId),
  ],
);

export const lessons = pgTable(
  'lessons',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    orderIndex: integer('order_index').notNull(),
    title: text('title').notNull(),
    arabicTitle: text('arabic_title').notNull(),
    assignedPortion: text('assigned_portion').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [index('lessons_course_id_idx').on(table.courseId)],
);

export const lessonMaterials = pgTable(
  'lesson_materials',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    arabicContent: text('arabic_content'),
    durationSeconds: integer('duration_seconds'),
    storageKey: text('storage_key'),
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }),
    fileSizeLabel: text('file_size_label'),
    pageReference: text('page_reference'),
    orderIndex: integer('order_index').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'lesson_materials_type_check',
      sql`type IN ('arabic_text','pdf','book_photo','metn_audio','shaykh_audio','resource_note')`,
    ),
    index('lesson_materials_lesson_id_idx').on(table.lessonId),
  ],
);

export const studentLessonCompletions = pgTable(
  'student_lesson_completions',
  {
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [primaryKey({ columns: [table.studentId, table.lessonId] })],
);
