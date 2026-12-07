import { sql } from 'drizzle-orm';
import { AnyPgColumn, boolean, check, date, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { users } from './users';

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
  },
  (table) => [
    check('registration_applications_gender_check', sql`gender IN ('female','male')`),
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
