import { sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  date,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { studentProfiles } from './profiles';
import { users } from './users';

/**
 * Certificate template — reusable design + eligibility config.
 * `design` holds all visual/content fields as JSONB so the designer
 * can evolve without schema migrations.
 */
export const certificateTemplates = pgTable(
  'certificate_templates',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    name: text('name').notNull(),
    titleEn: text('title_en').notNull(),
    titleAr: text('title_ar').notNull(),
    programName: text('program_name').notNull().default('Sabeelun Najaah'),
    orientation: text('orientation').notNull().default('landscape'),
    status: text('status').notNull().default('draft'),
    /** JSON: { backgroundColor, borderStyle, logoUrl, stampUrl, signatories[], bodyText, ... } */
    design: jsonb('design').notNull().default(sql`'{}'::jsonb`),
    /** JSON: { requireExamPass, minExamPercentage, requireResultType } */
    eligibilityConfig: jsonb('eligibility_config').notNull().default(sql`'{}'::jsonb`),
    autoIssue: boolean('auto_issue').notNull().default(false),
    createdBy: uuid('created_by')
      .notNull()
      .references((): AnyPgColumn => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'certificate_templates_status_check',
      sql`status IN ('draft','published','archived')`,
    ),
    check(
      'certificate_templates_orientation_check',
      sql`orientation IN ('landscape','portrait')`,
    ),
  ],
);

/**
 * Issued certificate — one row per student per template issuance.
 * `certificateNumber` is the human-readable unique ID printed on the cert.
 */
export const issuedCertificates = pgTable(
  'issued_certificates',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    certificateNumber: text('certificate_number').notNull().unique(),
    templateId: uuid('template_id')
      .notNull()
      .references((): AnyPgColumn => certificateTemplates.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    status: text('status').notNull().default('issued'),
    issueDate: date('issue_date').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    issuedBy: uuid('issued_by')
      .notNull()
      .references((): AnyPgColumn => users.id),
    /** Snapshot of student name at time of issuance */
    studentNameSnapshot: text('student_name_snapshot').notNull(),
    /** Snapshot of batch name at time of issuance */
    batchNameSnapshot: text('batch_name_snapshot').notNull(),
    /** Snapshot of program name at time of issuance */
    programNameSnapshot: text('program_name_snapshot').notNull(),
    /** Snapshot of completed mutoon titles at time of issuance */
    completedMutoonSnapshot: text('completed_mutoon_snapshot').array().default(sql`'{}'::text[]`),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: uuid('revoked_by').references((): AnyPgColumn => users.id),
    revocationReason: text('revocation_reason'),
    replacedById: uuid('replaced_by_id').references((): AnyPgColumn => issuedCertificates.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'issued_certificates_status_check',
      sql`status IN ('issued','published','revoked','replaced')`,
    ),
  ],
);
