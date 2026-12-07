import { sql } from 'drizzle-orm';
import { boolean, check, index, inet, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './users';

export const platformSettings = pgTable(
  'platform_settings',
  {
    id: integer('id').primaryKey().default(1),
    programName: text('program_name').notNull(),
    weeklyThathbeetDefaultEnabled: boolean('weekly_thathbeet_default_enabled')
      .notNull()
      .default(true),
    defaultExamPassPercentage: integer('default_exam_pass_percentage').notNull().default(70),
    defaultMaxRecitalSessions: integer('default_max_recital_sessions').notNull().default(8),
    allowStudentAudioUpload: boolean('allow_student_audio_upload').notNull().default(true),
    requirePrivacyAcknowledgment: boolean('require_privacy_acknowledgment')
      .notNull()
      .default(true),
    storageCleanupThresholdPercent: integer('storage_cleanup_threshold_percent')
      .notNull()
      .default(80),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedBy: uuid('updated_by').references(() => users.id),
  },
  (table) => [check('platform_settings_singleton_check', sql`id = 1`)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    actorId: uuid('actor_id').references(() => users.id),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: uuid('resource_id'),
    payload: jsonb('payload'),
    ipAddress: inet('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    index('audit_logs_actor_id_idx').on(table.actorId),
    index('audit_logs_created_at_idx').on(table.createdAt),
  ],
);
