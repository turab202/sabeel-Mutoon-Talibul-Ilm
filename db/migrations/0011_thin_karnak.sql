ALTER TABLE "registration_forms" ADD COLUMN "onboarding_configuration" jsonb;--> statement-breakpoint
ALTER TABLE "examinations" DROP COLUMN "google_form_url";