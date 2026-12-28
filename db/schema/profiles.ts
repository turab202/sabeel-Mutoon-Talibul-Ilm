import { sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { batches } from './batches';
import { recitalGroups } from './recitals';

export const studentProfiles = pgTable(
  'student_profiles',
  {
    id: uuid('id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    recitalGroupId: uuid('recital_group_id').references((): AnyPgColumn => recitalGroups.id),
    timeZone: text('time_zone').notNull(),
    enrolledAt: date('enrolled_at').notNull(),
    status: text('status').notNull(),
    dailyThathbeetStreak: integer('daily_thathbeet_streak').notNull().default(0),
    completedAssignments: integer('completed_assignments').notNull().default(0),
    totalAssigned: integer('total_assigned').notNull().default(0),
    phone: text('phone'),
    gender: text('gender'),
    country: text('country'),
    nationality: text('nationality'),
  },
  (table) => [
    check('student_profiles_status_check', sql`status IN ('active','on_leave')`),
    index('student_profiles_batch_id_idx').on(table.batchId),
    index('student_profiles_recital_group_id_idx').on(table.recitalGroupId),
  ],
);

export const teacherProfiles = pgTable('teacher_profiles', {
  id: uuid('id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  timeZone: text('time_zone').notNull(),
  focusDisciplines: text('focus_disciplines').array().notNull().default(sql`'{}'::text[]`),
});

export const teacherBatchAssignments = pgTable(
  'teacher_batch_assignments',
  {
    teacherId: uuid('teacher_id')
      .notNull()
      .references(() => teacherProfiles.id, { onDelete: 'cascade' }),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id, { onDelete: 'cascade' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [primaryKey({ columns: [table.teacherId, table.batchId] })],
);
