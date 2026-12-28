CREATE TABLE "registration_form_batches" (
	"form_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	CONSTRAINT "registration_form_batches_form_id_batch_id_pk" PRIMARY KEY("form_id","batch_id")
);
--> statement-breakpoint
CREATE TABLE "registration_forms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"form_type" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"opens_at" timestamp with time zone,
	"closes_at" timestamp with time zone,
	"instructions" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registration_forms_slug_unique" UNIQUE("slug"),
	CONSTRAINT "registration_forms_form_type_check" CHECK (form_type IN ('existing_student_onboarding','new_admission')),
	CONSTRAINT "registration_forms_status_check" CHECK (status IN ('draft','published','closed'))
);
--> statement-breakpoint
CREATE TABLE "account_activation_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "account_activation_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "batches" DROP CONSTRAINT "batches_status_check";--> statement-breakpoint
ALTER TABLE "student_profiles" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD COLUMN "gender" text;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD COLUMN "nationality" text;--> statement-breakpoint
ALTER TABLE "batches" ADD COLUMN IF NOT EXISTS "banner_image_url" text;--> statement-breakpoint
ALTER TABLE "batches" ADD COLUMN "registration_open" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "form_id" uuid;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "user_id" uuid;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "application_type" text;--> statement-breakpoint
ALTER TABLE "registration_form_batches" ADD CONSTRAINT "registration_form_batches_form_id_registration_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."registration_forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_form_batches" ADD CONSTRAINT "registration_form_batches_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_forms" ADD CONSTRAINT "registration_forms_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_activation_tokens" ADD CONSTRAINT "account_activation_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registration_form_batches_batch_id_idx" ON "registration_form_batches" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "account_activation_tokens_user_id_idx" ON "account_activation_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "account_activation_tokens_token_hash_idx" ON "account_activation_tokens" USING btree ("token_hash");--> statement-breakpoint
ALTER TABLE "registration_applications" ADD CONSTRAINT "registration_applications_form_id_registration_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."registration_forms"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD CONSTRAINT "registration_applications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_status_check" CHECK (status IN ('active','enrolling','completed','archived'));--> statement-breakpoint
ALTER TABLE "registration_applications" ADD CONSTRAINT "registration_applications_application_type_check" CHECK (application_type IN ('existing_student_onboarding','new_admission'));