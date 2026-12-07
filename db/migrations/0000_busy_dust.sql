CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "refresh_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"full_name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	"password_reset_token" text,
	"password_reset_expires_at" timestamp with time zone,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_role_check" CHECK (role IN ('student','teacher','admin'))
);
--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"batch_id" uuid NOT NULL,
	"recital_group_id" uuid,
	"time_zone" text NOT NULL,
	"enrolled_at" date NOT NULL,
	"status" text NOT NULL,
	"daily_thathbeet_streak" integer DEFAULT 0 NOT NULL,
	"completed_assignments" integer DEFAULT 0 NOT NULL,
	"total_assigned" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "student_profiles_status_check" CHECK (status IN ('active','on_leave'))
);
--> statement-breakpoint
CREATE TABLE "teacher_batch_assignments" (
	"teacher_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teacher_batch_assignments_teacher_id_batch_id_pk" PRIMARY KEY("teacher_id","batch_id")
);
--> statement-breakpoint
CREATE TABLE "teacher_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"time_zone" text NOT NULL,
	"focus_disciplines" text[] DEFAULT '{}'::text[] NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mutoon_books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"arabic_title" text NOT NULL,
	"author" text NOT NULL,
	"arabic_author" text NOT NULL,
	"discipline" text NOT NULL,
	"level" text NOT NULL,
	"total_sections" integer NOT NULL,
	"total_lines_or_items" integer NOT NULL,
	"summary" text NOT NULL,
	"sample_arabic_excerpt" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mutoon_books_discipline_check" CHECK (discipline IN ('Aqeedah','Hadith','Fiqh','Nahw','Mustalah','Adab')),
	CONSTRAINT "mutoon_books_level_check" CHECK (level IN ('Foundational','Intermediate','Advanced'))
);
--> statement-breakpoint
CREATE TABLE "programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"arabic_name" text NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "batch_completed_mutoon" (
	"batch_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"completed_at" date NOT NULL,
	"order_index" integer NOT NULL,
	CONSTRAINT "batch_completed_mutoon_batch_id_mutoon_id_pk" PRIMARY KEY("batch_id","mutoon_id")
);
--> statement-breakpoint
CREATE TABLE "batch_scoring_configs" (
	"batch_id" uuid PRIMARY KEY NOT NULL,
	"use_thathbeet" boolean DEFAULT true NOT NULL,
	"max_thathbeet" numeric(5, 2) DEFAULT '20' NOT NULL,
	"use_new_memorization" boolean DEFAULT true NOT NULL,
	"max_new_memorization" numeric(5, 2) DEFAULT '20' NOT NULL,
	"use_live_recital" boolean DEFAULT true NOT NULL,
	"max_live_recital" numeric(5, 2) DEFAULT '20' NOT NULL,
	"max_recital_sessions" integer DEFAULT 8 NOT NULL,
	"recital_calculation_method" text DEFAULT 'sum' NOT NULL,
	"recital_convert_target" numeric(5, 2),
	"use_weekly_thathbeet" boolean DEFAULT true NOT NULL,
	"max_weekly_thathbeet" numeric(5, 2) DEFAULT '10' NOT NULL,
	"use_written_exam" boolean DEFAULT true NOT NULL,
	"max_written_exam" numeric(5, 2) DEFAULT '20' NOT NULL,
	"use_oral_exam" boolean DEFAULT true NOT NULL,
	"max_oral_exam" numeric(5, 2) DEFAULT '10' NOT NULL,
	"exam_pass_percentage" integer DEFAULT 70 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batch_scoring_configs_recital_calculation_method_check" CHECK (recital_calculation_method IN ('sum','average','convert_to_fixed')),
	CONSTRAINT "batch_scoring_configs_exam_pass_percentage_check" CHECK (exam_pass_percentage >= 1 AND exam_pass_percentage <= 100)
);
--> statement-breakpoint
CREATE TABLE "batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"arabic_name" text NOT NULL,
	"level" text NOT NULL,
	"start_date" date NOT NULL,
	"time_zone" text NOT NULL,
	"status" text NOT NULL,
	"lead_teacher_id" uuid,
	"current_mutoon_id" uuid,
	"weekly_thathbeet_override" text DEFAULT 'inherit' NOT NULL,
	"weekly_thathbeet_note" text,
	"study_days" text[] DEFAULT '{}'::text[] NOT NULL,
	"summary" text NOT NULL,
	"audience_restriction" text,
	"registration_deadline" date,
	"supervisors" text,
	"curriculum_texts" text[] DEFAULT '{}'::text[],
	"recital_slot_options" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "batches_code_unique" UNIQUE("code"),
	CONSTRAINT "batches_status_check" CHECK (status IN ('active','enrolling','completed')),
	CONSTRAINT "batches_weekly_thathbeet_override_check" CHECK (weekly_thathbeet_override IN ('inherit','enabled','disabled')),
	CONSTRAINT "batches_audience_restriction_check" CHECK (audience_restriction IN ('sisters_only','brothers_only','open'))
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"teacher_id" uuid,
	"title" text NOT NULL,
	"arabic_title" text NOT NULL,
	"status" text NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"completed_lessons" integer DEFAULT 0 NOT NULL,
	"total_lessons" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courses_batch_mutoon_unique" UNIQUE("batch_id","mutoon_id"),
	CONSTRAINT "courses_status_check" CHECK (status IN ('active','completed','upcoming'))
);
--> statement-breakpoint
CREATE TABLE "lesson_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"arabic_content" text,
	"duration_seconds" integer,
	"storage_key" text,
	"file_size_bytes" bigint,
	"file_size_label" text,
	"page_reference" text,
	"order_index" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_materials_type_check" CHECK (type IN ('arabic_text','pdf','book_photo','metn_audio','shaykh_audio','resource_note'))
);
--> statement-breakpoint
CREATE TABLE "lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"title" text NOT NULL,
	"arabic_title" text NOT NULL,
	"assigned_portion" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_lesson_completions" (
	"student_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_lesson_completions_student_id_lesson_id_pk" PRIMARY KEY("student_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"lesson_id" uuid,
	"weekly_portion_id" uuid,
	"category" text NOT NULL,
	"source" text DEFAULT 'teacher_created' NOT NULL,
	"cadence" text NOT NULL,
	"title" text NOT NULL,
	"portion_label" text NOT NULL,
	"arabic_excerpt" text NOT NULL,
	"assigned_date" date NOT NULL,
	"day_label" text,
	"week_start_date" date,
	"week_end_date" date,
	"due_date" timestamp with time zone NOT NULL,
	"week_number" integer NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assignments_category_check" CHECK (category IN ('daily_thathbeet','new_memorization','weekly_thathbeet')),
	CONSTRAINT "assignments_source_check" CHECK (source IN ('weekly_portion','teacher_created')),
	CONSTRAINT "assignments_cadence_check" CHECK (cadence IN ('daily','weekly_once'))
);
--> statement-breakpoint
CREATE TABLE "study_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"weekly_thathbeet_course_id" uuid,
	"week_number" integer NOT NULL,
	"date" date NOT NULL,
	"day_label" text NOT NULL,
	"submission_deadline" text NOT NULL,
	"daily_thathbeet_portion" text NOT NULL,
	"new_memorization_portion" text NOT NULL,
	"weekly_thathbeet_portion" text,
	"shaykh_audio_title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_schedules_batch_date_unique" UNIQUE("batch_id","date")
);
--> statement-breakpoint
CREATE TABLE "weekly_portion_packs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"week_number" integer NOT NULL,
	"title" text NOT NULL,
	"portion_label" text NOT NULL,
	"published_at" date NOT NULL,
	"teacher_name" text NOT NULL,
	"photo_storage_key" text,
	"arabic_text_slide" text NOT NULL,
	"english_book_heading" text,
	"audio_title" text NOT NULL,
	"audio_storage_key" text,
	"audio_duration_seconds" integer NOT NULL,
	"explanation_audio_title" text,
	"explanation_audio_storage_key" text,
	"explanation_audio_duration_seconds" integer,
	"explanation_notes" text NOT NULL,
	"book_page_reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audio_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"category" text NOT NULL,
	"mutoon_title" text NOT NULL,
	"portion_label" text NOT NULL,
	"status" text DEFAULT 'not_submitted' NOT NULL,
	"duration_seconds" integer DEFAULT 0 NOT NULL,
	"assigned_date" date,
	"submission_date" date,
	"submitted_at" timestamp with time zone,
	"recording_source" text DEFAULT 'none' NOT NULL,
	"audio_storage_key" text,
	"audio_deleted_at" timestamp with time zone,
	"attempt_number" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audio_submissions_category_check" CHECK (category IN ('daily_thathbeet','new_memorization','weekly_thathbeet')),
	CONSTRAINT "audio_submissions_status_check" CHECK (status IN ('not_submitted','submitted')),
	CONSTRAINT "audio_submissions_recording_source_check" CHECK (recording_source IN ('browser_mic','audio_upload','none'))
);
--> statement-breakpoint
CREATE TABLE "recital_attendance" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"participation_status" text DEFAULT 'scheduled' NOT NULL,
	"marks_awarded" numeric(5, 2),
	"teacher_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recital_attendance_session_student_unique" UNIQUE("session_id","student_id"),
	CONSTRAINT "recital_attendance_participation_status_check" CHECK (participation_status IN ('scheduled','attended','absent','excused'))
);
--> statement-breakpoint
CREATE TABLE "recital_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"name" text NOT NULL,
	"teacher_id" uuid,
	"day_of_week" text NOT NULL,
	"time_utc" text NOT NULL,
	"display_schedule" text NOT NULL,
	"time_zone" text NOT NULL,
	"zoom_meeting_link" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recital_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"date" date NOT NULL,
	"time_label" text NOT NULL,
	"revision_material" text NOT NULL,
	"zoom_link" text NOT NULL,
	"instructions" text,
	"max_recital_marks" numeric(5, 2) DEFAULT '2.5' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "examination_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"examination_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"submission_status" text DEFAULT 'not_started' NOT NULL,
	"score_label" text,
	"teacher_feedback" text,
	"submitted_at" timestamp with time zone,
	"graded_at" timestamp with time zone,
	"graded_by" uuid,
	CONSTRAINT "examination_submissions_exam_student_unique" UNIQUE("examination_id","student_id"),
	CONSTRAINT "examination_submissions_submission_status_check" CHECK (submission_status IN ('not_started','submitted','graded'))
);
--> statement-breakpoint
CREATE TABLE "examinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"mutoon_id" uuid NOT NULL,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"scheduled_date" date NOT NULL,
	"time_slot" text NOT NULL,
	"time_zone" text NOT NULL,
	"zoom_link" text,
	"google_form_url" text,
	"availability_status" text DEFAULT 'upcoming' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "examinations_type_check" CHECK (type IN ('oral','written')),
	CONSTRAINT "examinations_availability_status_check" CHECK (availability_status IN ('upcoming','open','completed'))
);
--> statement-breakpoint
CREATE TABLE "student_result_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"mutoon_title" text NOT NULL,
	"result_type" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"thathbeet_marks" numeric(5, 2),
	"new_memorization_marks" numeric(5, 2),
	"live_recital_marks" numeric(5, 2),
	"live_recital_sessions_attended" integer,
	"weekly_thathbeet_marks" numeric(5, 2),
	"written_exam_marks" numeric(5, 2),
	"oral_exam_marks" numeric(5, 2),
	"total_marks" numeric(6, 2) NOT NULL,
	"max_total_marks" numeric(6, 2) NOT NULL,
	"combined_exam_score" numeric(5, 2),
	"max_combined_exam_score" numeric(5, 2) NOT NULL,
	"exam_percentage" integer,
	"exam_pass_status" text DEFAULT 'not_applicable' NOT NULL,
	"published_at" date,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_by" uuid,
	"teacher_remarks" text,
	CONSTRAINT "student_result_records_result_type_check" CHECK (result_type IN ('weekly_result','assessment_result','final_result')),
	CONSTRAINT "student_result_records_status_check" CHECK (status IN ('draft','published')),
	CONSTRAINT "student_result_records_exam_pass_status_check" CHECK (exam_pass_status IN ('pass','fail','not_applicable'))
);
--> statement-breakpoint
CREATE TABLE "weekly_result_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"mutoon_title" text NOT NULL,
	"week_number" integer NOT NULL,
	"week_label" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"daily_thathbeet_score" numeric(5, 2) DEFAULT '0' NOT NULL,
	"daily_thathbeet_max" numeric(5, 2) NOT NULL,
	"new_memorization_score" numeric(5, 2) DEFAULT '0' NOT NULL,
	"new_memorization_max" numeric(5, 2) NOT NULL,
	"weekly_thathbeet_score" numeric(5, 2),
	"weekly_thathbeet_max" numeric(5, 2),
	"live_recital_score" numeric(5, 2) DEFAULT '0' NOT NULL,
	"live_recital_max" numeric(5, 2) NOT NULL,
	"recital_attended" boolean DEFAULT false NOT NULL,
	"weekly_total" numeric(6, 2) NOT NULL,
	"weekly_max" numeric(6, 2) NOT NULL,
	"teacher_feedback" text DEFAULT '' NOT NULL,
	"published_at" date,
	CONSTRAINT "weekly_result_records_student_course_week_unique" UNIQUE("student_id","course_id","week_number"),
	CONSTRAINT "weekly_result_records_status_check" CHECK (status IN ('draft','published'))
);
--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"category" text,
	"audience" text NOT NULL,
	"batch_id" uuid,
	"priority" text NOT NULL,
	"published_at" date NOT NULL,
	"expires_at" date,
	"attachment_title" text,
	"attachment_url" text,
	"archived" boolean DEFAULT false NOT NULL,
	"author_id" uuid,
	"author_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "announcements_category_check" CHECK (category IN ('general_notice','weekly_schedule','results_published','exam_announcement','live_recital_notice','mutoon_update','other')),
	CONSTRAINT "announcements_audience_check" CHECK (audience IN ('all','batch','teachers')),
	CONSTRAINT "announcements_priority_check" CHECK (priority IN ('standard','important'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_user_id" uuid NOT NULL,
	"recipient_role" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone,
	"href" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registration_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"age" text,
	"gender" text,
	"nationality" text,
	"country" text NOT NULL,
	"time_zone" text NOT NULL,
	"preferred_batch_id" uuid,
	"recital_group_preference" text,
	"arabic_reading_level" text NOT NULL,
	"prior_mutoon_experience" text NOT NULL,
	"motivation" text,
	"weekly_commitment_hours" text NOT NULL,
	"agreed_expectations" boolean DEFAULT false NOT NULL,
	"agreed_privacy_covenant" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"submitted_at" date NOT NULL,
	"assigned_batch_name" text,
	"reviewer_notes" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registration_applications_reference_code_unique" UNIQUE("reference_code"),
	CONSTRAINT "registration_applications_gender_check" CHECK (gender IN ('female','male')),
	CONSTRAINT "registration_applications_status_check" CHECK (status IN ('submitted','under_review','interview_scheduled','accepted','waitlisted','declined'))
);
--> statement-breakpoint
CREATE TABLE "waitlist_interest_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"country" text NOT NULL,
	"time_zone" text NOT NULL,
	"preferred_level" text NOT NULL,
	"notes" text,
	"submitted_at" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"actor_role" text NOT NULL,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" uuid,
	"payload" jsonb,
	"ip_address" "inet",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"program_name" text NOT NULL,
	"weekly_thathbeet_default_enabled" boolean DEFAULT true NOT NULL,
	"default_exam_pass_percentage" integer DEFAULT 70 NOT NULL,
	"default_max_recital_sessions" integer DEFAULT 8 NOT NULL,
	"allow_student_audio_upload" boolean DEFAULT true NOT NULL,
	"require_privacy_acknowledgment" boolean DEFAULT true NOT NULL,
	"storage_cleanup_threshold_percent" integer DEFAULT 80 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "platform_settings_singleton_check" CHECK (id = 1)
);
--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_recital_group_id_recital_groups_id_fk" FOREIGN KEY ("recital_group_id") REFERENCES "public"."recital_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_batch_assignments" ADD CONSTRAINT "teacher_batch_assignments_teacher_id_teacher_profiles_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teacher_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_batch_assignments" ADD CONSTRAINT "teacher_batch_assignments_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_completed_mutoon" ADD CONSTRAINT "batch_completed_mutoon_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_completed_mutoon" ADD CONSTRAINT "batch_completed_mutoon_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_scoring_configs" ADD CONSTRAINT "batch_scoring_configs_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_lead_teacher_id_teacher_profiles_id_fk" FOREIGN KEY ("lead_teacher_id") REFERENCES "public"."teacher_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_current_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("current_mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_teacher_id_teacher_profiles_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teacher_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_materials" ADD CONSTRAINT "lesson_materials_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_lesson_completions" ADD CONSTRAINT "student_lesson_completions_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_lesson_completions" ADD CONSTRAINT "student_lesson_completions_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_weekly_portion_id_weekly_portion_packs_id_fk" FOREIGN KEY ("weekly_portion_id") REFERENCES "public"."weekly_portion_packs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_schedules" ADD CONSTRAINT "study_schedules_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_schedules" ADD CONSTRAINT "study_schedules_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_schedules" ADD CONSTRAINT "study_schedules_weekly_thathbeet_course_id_courses_id_fk" FOREIGN KEY ("weekly_thathbeet_course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_portion_packs" ADD CONSTRAINT "weekly_portion_packs_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_portion_packs" ADD CONSTRAINT "weekly_portion_packs_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_portion_packs" ADD CONSTRAINT "weekly_portion_packs_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audio_submissions" ADD CONSTRAINT "audio_submissions_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audio_submissions" ADD CONSTRAINT "audio_submissions_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audio_submissions" ADD CONSTRAINT "audio_submissions_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_attendance" ADD CONSTRAINT "recital_attendance_session_id_recital_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."recital_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_attendance" ADD CONSTRAINT "recital_attendance_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_groups" ADD CONSTRAINT "recital_groups_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_groups" ADD CONSTRAINT "recital_groups_teacher_id_teacher_profiles_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teacher_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_sessions" ADD CONSTRAINT "recital_sessions_group_id_recital_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."recital_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recital_sessions" ADD CONSTRAINT "recital_sessions_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_submissions" ADD CONSTRAINT "examination_submissions_examination_id_examinations_id_fk" FOREIGN KEY ("examination_id") REFERENCES "public"."examinations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_submissions" ADD CONSTRAINT "examination_submissions_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examination_submissions" ADD CONSTRAINT "examination_submissions_graded_by_teacher_profiles_id_fk" FOREIGN KEY ("graded_by") REFERENCES "public"."teacher_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_mutoon_id_mutoon_books_id_fk" FOREIGN KEY ("mutoon_id") REFERENCES "public"."mutoon_books"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_result_records" ADD CONSTRAINT "student_result_records_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_result_records" ADD CONSTRAINT "student_result_records_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_result_records" ADD CONSTRAINT "student_result_records_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_result_records" ADD CONSTRAINT "student_result_records_published_by_users_id_fk" FOREIGN KEY ("published_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_result_records" ADD CONSTRAINT "weekly_result_records_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_result_records" ADD CONSTRAINT "weekly_result_records_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_result_records" ADD CONSTRAINT "weekly_result_records_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_user_id_users_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD CONSTRAINT "registration_applications_preferred_batch_id_batches_id_fk" FOREIGN KEY ("preferred_batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD CONSTRAINT "registration_applications_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_token_hash_idx" ON "refresh_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "student_profiles_batch_id_idx" ON "student_profiles" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "student_profiles_recital_group_id_idx" ON "student_profiles" USING btree ("recital_group_id");--> statement-breakpoint
CREATE INDEX "lesson_materials_lesson_id_idx" ON "lesson_materials" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "lessons_course_id_idx" ON "lessons" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "assignments_batch_assigned_date_idx" ON "assignments" USING btree ("batch_id","assigned_date");--> statement-breakpoint
CREATE INDEX "assignments_batch_category_idx" ON "assignments" USING btree ("batch_id","category");--> statement-breakpoint
CREATE INDEX "assignments_week_batch_idx" ON "assignments" USING btree ("week_number","batch_id");--> statement-breakpoint
CREATE INDEX "assignments_weekly_portion_id_idx" ON "assignments" USING btree ("weekly_portion_id");--> statement-breakpoint
CREATE INDEX "weekly_portion_packs_batch_week_idx" ON "weekly_portion_packs" USING btree ("batch_id","week_number");--> statement-breakpoint
CREATE INDEX "audio_submissions_student_id_idx" ON "audio_submissions" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "audio_submissions_batch_assigned_date_idx" ON "audio_submissions" USING btree ("batch_id","assigned_date");--> statement-breakpoint
CREATE INDEX "audio_submissions_batch_category_submission_date_idx" ON "audio_submissions" USING btree ("batch_id","category","submission_date");--> statement-breakpoint
CREATE INDEX "audio_submissions_submitted_at_idx" ON "audio_submissions" USING btree ("submitted_at");--> statement-breakpoint
CREATE INDEX "audio_submissions_audio_storage_key_idx" ON "audio_submissions" USING btree ("audio_storage_key") WHERE audio_storage_key IS NOT NULL;--> statement-breakpoint
CREATE INDEX "announcements_batch_id_idx" ON "announcements" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "notifications_recipient_unread_idx" ON "notifications" USING btree ("recipient_user_id") WHERE read_at IS NULL;--> statement-breakpoint
CREATE INDEX "registration_applications_email_idx" ON "registration_applications" USING btree ("email");--> statement-breakpoint
CREATE INDEX "waitlist_interest_records_email_idx" ON "waitlist_interest_records" USING btree ("email");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");