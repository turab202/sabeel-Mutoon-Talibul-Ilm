import { sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  date,
  index,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { users } from './users';

export const registrationForms = pgTable(
  'registration_forms',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description'),
    formType: text('form_type').notNull(),
    status: text('status').notNull().default('draft'),
    opensAt: timestamp('opens_at', { withTimezone: true }),
    closesAt: timestamp('closes_at', { withTimezone: true }),
    instructions: text('instructions'),
    configuration: jsonb('configuration'),
    onboardingConfiguration: jsonb('onboarding_configuration'),
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check(
      'registration_forms_form_type_check',
      sql`form_type IN ('existing_student_onboarding','new_admission')`,
    ),
    check('registration_forms_status_check', sql`status IN ('draft','published','closed')`),
  ],
);

export const registrationFormBatches = pgTable(
  'registration_form_batches',
  {
    formId: uuid('form_id')
      .notNull()
      .references(() => registrationForms.id, { onDelete: 'cascade' }),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.formId, table.batchId] }),
    index('registration_form_batches_batch_id_idx').on(table.batchId),
  ],
);

export const registrationApplications = pgTable(
  'registration_applications',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    referenceCode: text('reference_code').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    age: text('age'),
    gender: text('gender'),
    nationality: text('nationality'),
    country: text('country').notNull(),
    timeZone: text('time_zone').notNull(),
    preferredBatchId: uuid('preferred_batch_id').references((): AnyPgColumn => batches.id),
    recitalGroupPreference: text('recital_group_preference'),
    arabicReadingLevel: text('arabic_reading_level').notNull(),
    priorMutoonExperience: text('prior_mutoon_experience').notNull(),
    motivation: text('motivation'),
    weeklyCommitmentHours: text('weekly_commitment_hours').notNull(),
    agreedExpectations: boolean('agreed_expectations').notNull().default(false),
    agreedPrivacyCovenant: boolean('agreed_privacy_covenant').notNull().default(false),
    status: text('status').notNull().default('submitted'),
    submittedAt: date('submitted_at').notNull(),
    assignedBatchName: text('assigned_batch_name'),
    reviewerNotes: text('reviewer_notes'),
    reviewedBy: uuid('reviewed_by').references(() => users.id),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
    formId: uuid('form_id').references(() => registrationForms.id),
    userId: uuid('user_id').references(() => users.id),
    applicationType: text('application_type'),
  },
  (table) => [
    check('registration_applications_gender_check', sql`gender IN ('female','male')`),
    check(
      'registration_applications_application_type_check',
      sql`application_type IN ('existing_student_onboarding','new_admission')`,
    ),
    check(
      'registration_applications_status_check',
      sql`status IN ('submitted','under_review','interview_scheduled','accepted','waitlisted','declined')`,
    ),
    index('registration_applications_email_idx').on(table.email),
  ],
);

export const waitlistInterestRecords = pgTable(
  'waitlist_interest_records',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    country: text('country').notNull(),
    timeZone: text('time_zone').notNull(),
    preferredLevel: text('preferred_level').notNull(),
    notes: text('notes'),
    submittedAt: date('submitted_at').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [index('waitlist_interest_records_email_idx').on(table.email)],
);
