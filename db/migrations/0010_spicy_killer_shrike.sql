CREATE TABLE "certificate_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"title_en" text NOT NULL,
	"title_ar" text NOT NULL,
	"program_name" text DEFAULT 'Sabeelun Najaah' NOT NULL,
	"orientation" text DEFAULT 'landscape' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"design" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"eligibility_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"auto_issue" boolean DEFAULT false NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "certificate_templates_status_check" CHECK (status IN ('draft','published','archived')),
	CONSTRAINT "certificate_templates_orientation_check" CHECK (orientation IN ('landscape','portrait'))
);
--> statement-breakpoint
CREATE TABLE "issued_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"certificate_number" text NOT NULL,
	"template_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"status" text DEFAULT 'issued' NOT NULL,
	"issue_date" date NOT NULL,
	"published_at" timestamp with time zone,
	"issued_by" uuid NOT NULL,
	"student_name_snapshot" text NOT NULL,
	"batch_name_snapshot" text NOT NULL,
	"program_name_snapshot" text NOT NULL,
	"completed_mutoon_snapshot" text[] DEFAULT '{}'::text[],
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	"revocation_reason" text,
	"replaced_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issued_certificates_certificate_number_unique" UNIQUE("certificate_number"),
	CONSTRAINT "issued_certificates_status_check" CHECK (status IN ('issued','published','revoked','replaced'))
);
--> statement-breakpoint
ALTER TABLE "recital_groups" ALTER COLUMN "batch_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "recital_attendance" ADD COLUMN "recited_full_matn" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "recital_attendance" ADD COLUMN "oral_exam_mark" numeric(5, 2);--> statement-breakpoint
ALTER TABLE "registration_forms" ADD COLUMN "configuration" jsonb;--> statement-breakpoint
ALTER TABLE "certificate_templates" ADD CONSTRAINT "certificate_templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_template_id_certificate_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."certificate_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_student_id_student_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_issued_by_users_id_fk" FOREIGN KEY ("issued_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_revoked_by_users_id_fk" FOREIGN KEY ("revoked_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issued_certificates" ADD CONSTRAINT "issued_certificates_replaced_by_id_issued_certificates_id_fk" FOREIGN KEY ("replaced_by_id") REFERENCES "public"."issued_certificates"("id") ON DELETE no action ON UPDATE no action;