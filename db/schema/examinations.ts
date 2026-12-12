import { sql } from 'drizzle-orm';
import { AnyPgColumn, boolean, check, date, integer, jsonb, numeric, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { batches } from './batches';
import { mutoonBooks } from './programs';
import { studentProfiles, teacherProfiles } from './profiles';
import { users } from './users';
import { recitalSessions } from './recitals';

export const examinations = pgTable(
  'examinations',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    mutoonId: uuid('mutoon_id')
      .notNull()
      .references(() => mutoonBooks.id),
    title: text('title').notNull(),
    type: text('type').notNull(),
    scheduledDate: date('scheduled_date').notNull(),
    timeSlot: text('time_slot').notNull(),
    timeZone: text('time_zone').notNull(),
    zoomLink: text('zoom_link'),
    googleFormUrl: text('google_form_url'),
    availabilityStatus: text('availability_status').notNull().default('upcoming'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check('examinations_type_check', sql`type IN ('oral','written')`),
    check(
      'examinations_availability_status_check',
      sql`availability_status IN ('upcoming','open','completed')`,
    ),
  ],
);

export const examinationSubmissions = pgTable(
  'examination_submissions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    examinationId: uuid('examination_id')
      .notNull()
      .references(() => examinations.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    submissionStatus: text('submission_status').notNull().default('not_started'),
    scoreLabel: text('score_label'),
    teacherFeedback: text('teacher_feedback'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    gradedAt: timestamp('graded_at', { withTimezone: true }),
    gradedBy: uuid('graded_by').references((): AnyPgColumn => teacherProfiles.id),
  },
  (table) => [
    check(
      'examination_submissions_submission_status_check',
      sql`submission_status IN ('not_started','submitted','graded')`,
    ),
    unique('examination_submissions_exam_student_unique').on(
      table.examinationId,
      table.studentId,
    ),
  ],
);

// ─── Smart Examination System tables ────────────────────────────────────────

export const examPapers = pgTable(
  'exam_papers',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    examinationId: uuid('examination_id').references((): AnyPgColumn => examinations.id),
    title: text('title').notNull(),
    description: text('description'),
    instructions: text('instructions'),
    totalMarks: numeric('total_marks', { precision: 6, scale: 2 }).notNull().default('0'),
    passingPercentage: integer('passing_percentage').notNull().default(70),
    durationMinutes: integer('duration_minutes').notNull().default(60),
    allowedAttempts: integer('allowed_attempts').notNull().default(1),
    randomizeQuestions: boolean('randomize_questions').notNull().default(false),
    randomizeOptions: boolean('randomize_options').notNull().default(false),
    showAnswersAfterRelease: boolean('show_answers_after_release').notNull().default(true),
    status: text('status').notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdBy: uuid('created_by').references((): AnyPgColumn => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    check('exam_papers_status_check', sql`status IN ('draft','published','archived')`),
  ],
);

export const examQuestions = pgTable(
  'exam_questions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    paperId: uuid('paper_id')
      .notNull()
      .references((): AnyPgColumn => examPapers.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    questionText: text('question_text').notNull(),
    arabicText: text('arabic_text'),
    marks: numeric('marks', { precision: 5, scale: 2 }).notNull().default('1'),
    explanation: text('explanation'),
    imageUrl: text('image_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    unique('exam_questions_paper_order_unique').on(table.paperId, table.orderIndex),
  ],
);

export const examOptions = pgTable(
  'exam_options',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    questionId: uuid('question_id')
      .notNull()
      .references((): AnyPgColumn => examQuestions.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    optionText: text('option_text').notNull(),
    arabicText: text('arabic_text'),
    isCorrect: boolean('is_correct').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    unique('exam_options_question_order_unique').on(table.questionId, table.orderIndex),
  ],
);

export const examSessions = pgTable(
  'exam_sessions',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    examinationId: uuid('examination_id')
      .notNull()
      .references((): AnyPgColumn => examinations.id),
    paperId: uuid('paper_id')
      .notNull()
      .references((): AnyPgColumn => examPapers.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    batchId: uuid('batch_id')
      .notNull()
      .references((): AnyPgColumn => batches.id),
    attemptNumber: integer('attempt_number').notNull().default(1),
    status: text('status').notNull().default('not_started'),
    startedAt: timestamp('started_at', { withTimezone: true }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    autoSubmitted: boolean('auto_submitted').notNull().default(false),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    score: numeric('score', { precision: 6, scale: 2 }),
    percentage: numeric('percentage', { precision: 5, scale: 2 }),
    passed: boolean('passed'),
    gradedAt: timestamp('graded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    unique('exam_sessions_exam_student_attempt_unique').on(
      table.examinationId,
      table.studentId,
      table.attemptNumber,
    ),
    check(
      'exam_sessions_status_check',
      sql`status IN ('not_started','in_progress','submitted','timed_out','graded')`,
    ),
  ],
);

export const examAnswers = pgTable(
  'exam_answers',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    sessionId: uuid('session_id')
      .notNull()
      .references((): AnyPgColumn => examSessions.id, { onDelete: 'cascade' }),
    questionId: uuid('question_id')
      .notNull()
      .references((): AnyPgColumn => examQuestions.id),
    selectedOptionId: uuid('selected_option_id').references(
      (): AnyPgColumn => examOptions.id,
    ),
    answeredAt: timestamp('answered_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    unique('exam_answers_session_question_unique').on(table.sessionId, table.questionId),
  ],
);

export const examEligibility = pgTable(
  'exam_eligibility',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    examinationId: uuid('examination_id')
      .notNull()
      .references((): AnyPgColumn => examinations.id),
    studentId: uuid('student_id')
      .notNull()
      .references((): AnyPgColumn => studentProfiles.id),
    isEligible: boolean('is_eligible').notNull().default(false),
    eligibilitySource: text('eligibility_source').notNull(),
    recitalSessionId: uuid('recital_session_id').references(
      (): AnyPgColumn => recitalSessions.id,
    ),
    exceptionReason: text('exception_reason'),
    grantedBy: uuid('granted_by').references((): AnyPgColumn => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().default(sql`now()`),
  },
  (table) => [
    unique('exam_eligibility_exam_student_unique').on(table.examinationId, table.studentId),
    check(
      'exam_eligibility_source_check',
      sql`eligibility_source IN ('recital_attendance','admin_exception','automatic')`,
    ),
  ],
);

export const examAuditLogs = pgTable('exam_audit_logs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  examinationId: uuid('examination_id').references((): AnyPgColumn => examinations.id),
  actorId: uuid('actor_id')
    .notNull()
    .references((): AnyPgColumn => users.id),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: uuid('resource_id'),
  payload: jsonb('payload'),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().default(sql`now()`),
});
