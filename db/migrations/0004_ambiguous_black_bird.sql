CREATE TABLE "admin_permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"permission" text NOT NULL,
	"batch_id" uuid,
	"granted_by" uuid NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "admin_permissions_grant_unique" UNIQUE("user_id","permission","batch_id"),
	CONSTRAINT "admin_permissions_permission_check" CHECK (permission IN ('manage_users','manage_batches','manage_curriculum','manage_platform_settings','view_all_results','conduct_recitals','conduct_oral_exams','manage_examinations','publish_results','grant_permissions'))
);
--> statement-breakpoint
ALTER TABLE "recital_attendance" DROP CONSTRAINT "recital_attendance_participation_status_check";--> statement-breakpoint
ALTER TABLE "recital_attendance" ALTER COLUMN "participation_status" SET DEFAULT 'absent';--> statement-breakpoint
ALTER TABLE "audio_submissions" ADD COLUMN "mark" numeric(3, 1) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "audio_submissions" ADD COLUMN "due_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_permissions" ADD CONSTRAINT "admin_permissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_permissions" ADD CONSTRAINT "admin_permissions_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_permissions" ADD CONSTRAINT "admin_permissions_granted_by_users_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_permissions_user_id_idx" ON "admin_permissions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_permissions_permission_idx" ON "admin_permissions" USING btree ("permission");--> statement-breakpoint
ALTER TABLE "recital_attendance" ADD CONSTRAINT "recital_attendance_participation_status_check" CHECK (participation_status IN ('participated','absent'));