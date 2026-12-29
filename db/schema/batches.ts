import { sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { mutoonBooks, programs } from './programs';
import { teacherProfiles } from './profiles';

export const batches = pgTable(
  'batches',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    programId: uuid('program_id')
      .notNull()
      .references(() => programs.id),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    arabicName: text('arabic_name').notNull(),
    level: text('level').notNull(),
    startDate: date('start_date').notNull(),
    timeZone: text('time_zone').notNull(),
    status: text('status').notNull(),
    leadTeacherId: uuid('lead_teacher_id').references(
      (): AnyPgColumn => teacherProfiles.id,
    ),
    currentMutoonId: uuid('current_mutoon_id').references(() => mutoonBooks.id),
    weeklyThathbeetOverride: text('weekly_thathbeet_override')
      .notNull()
      .default('inherit'),
    weeklyThathbeetNote: text('weekly_thathbeet_note'),
    studyDays: text('study_days').array().notNull().default(sql`'{}'::text[]`),
    summary: text('summary').notNull(),
    audienceRestriction: text('audience_restriction'),
    registrationDeadline: date('registration_deadline'),
    supervisors: text('supervisors'),
    curriculumTexts: text('curriculum_texts').array().default(sql`'{}'::text[]`),
    recitalSlotOptions: jsonb('recital_slot_options'),
    bannerImageUrl: text('banner_image_url'),
    registrationOpen: boolean('registration_open').notNull().default(false),
    registrationOpensAt: date('registration_opens_at'),
    registrationClosesAt: date('registration_closes_at'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'batches_status_check',
      sql`status IN ('active','enrolling','completed','archived')`,
    ),
    check(
      'batches_weekly_thathbeet_override_check',
      sql`weekly_thathbeet_override IN ('inherit','enabled','disabled')`,
    ),
    check(
      'batches_audience_restriction_check',
      sql`audience_restriction IN ('sisters_only','brothers_only','open')`,
    ),
  ],
);

export const batchCompletedMutoon = pgTable(
  'batch_completed_mutoon',
  {
    batchId: uuid('batch_id')
      .notNull()
      .references(() => batches.id, { onDelete: 'cascade' }),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id, { onDelete: 'restrict' }),
    completedAt: date('completed_at').notNull(),
    orderIndex: integer('order_index').notNull(),
  },
  (table) => [primaryKey({ columns: [table.batchId, table.mutoonId] })],
);

export const batchScoringConfigs = pgTable(
  'batch_scoring_configs',
  {
    batchId: uuid('batch_id')
      .primaryKey()
      .references(() => batches.id, { onDelete: 'cascade' }),
    useThathbeet: boolean('use_thathbeet').notNull().default(true),
    maxThathbeet: numeric('max_thathbeet', { precision: 5, scale: 2 }).notNull().default('20'),
    useNewMemorization: boolean('use_new_memorization').notNull().default(true),
    maxNewMemorization: numeric('max_new_memorization', { precision: 5, scale: 2 })
      .notNull()
      .default('20'),
    useLiveRecital: boolean('use_live_recital').notNull().default(true),
    maxLiveRecital: numeric('max_live_recital', { precision: 5, scale: 2 })
      .notNull()
      .default('20'),
    maxRecitalSessions: integer('max_recital_sessions').notNull().default(8),
    recitalCalculationMethod: text('recital_calculation_method').notNull().default('sum'),
    recitalConvertTarget: numeric('recital_convert_target', { precision: 5, scale: 2 }),
    useWeeklyThathbeet: boolean('use_weekly_thathbeet').notNull().default(true),
    maxWeeklyThathbeet: numeric('max_weekly_thathbeet', { precision: 5, scale: 2 })
      .notNull()
      .default('10'),
    useWrittenExam: boolean('use_written_exam').notNull().default(true),
    maxWrittenExam: numeric('max_written_exam', { precision: 5, scale: 2 })
      .notNull()
      .default('20'),
    useOralExam: boolean('use_oral_exam').notNull().default(true),
    maxOralExam: numeric('max_oral_exam', { precision: 5, scale: 2 }).notNull().default('10'),
    examPassPercentage: integer('exam_pass_percentage').notNull().default(70),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'batch_scoring_configs_recital_calculation_method_check',
      sql`recital_calculation_method IN ('sum','average','convert_to_fixed')`,
    ),
    check(
      'batch_scoring_configs_exam_pass_percentage_check',
      sql`exam_pass_percentage >= 1 AND exam_pass_percentage <= 100`,
    ),
  ],
);
