-- Migration 0003: admin_permissions, recital_attendance fix, audio_submissions mark/due_date

-- 1. Add mark and due_date to audio_submissions
ALTER TABLE "audio_submissions"
  ADD COLUMN IF NOT EXISTS "mark" numeric(3,1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "due_date" timestamp with time zone;

-- Back-fill due_date from assignments for existing rows
UPDATE "audio_submissions" AS s
  SET "due_date" = a."due_date"
  FROM "assignments" a
  WHERE s."assignment_id" = a."id"
  AND s."due_date" IS NULL;

-- Use now() as fallback for any rows with no matching assignment
UPDATE "audio_submissions" SET "due_date" = now() WHERE "due_date" IS NULL;

ALTER TABLE "audio_submissions" ALTER COLUMN "due_date" SET NOT NULL;

-- Back-fill mark from submitted_at vs due_date
UPDATE "audio_submissions"
  SET "mark" = CASE
    WHEN "status" = 'not_submitted' THEN 0
    WHEN "submitted_at" <= "due_date" THEN 1.0
    ELSE 0.5
  END;

-- 2. Fix recital_attendance participation_status constraint
ALTER TABLE "recital_attendance"
  DROP CONSTRAINT IF EXISTS "recital_attendance_participation_status_check";

-- Widen to include both old and new values
ALTER TABLE "recital_attendance"
  ADD CONSTRAINT "recital_attendance_participation_status_check"
  CHECK (participation_status IN ('participated','absent','scheduled','attended','excused'));

-- Backfill old values to new
UPDATE "recital_attendance"
  SET "participation_status" = 'participated'
  WHERE "participation_status" = 'attended';

UPDATE "recital_attendance"
  SET "participation_status" = 'absent'
  WHERE "participation_status" IN ('excused','scheduled');

-- Tighten to v3.0 values only
ALTER TABLE "recital_attendance"
  DROP CONSTRAINT "recital_attendance_participation_status_check";

ALTER TABLE "recital_attendance"
  ADD CONSTRAINT "recital_attendance_participation_status_check"
  CHECK (participation_status IN ('participated','absent'));

-- Default must satisfy the tightened constraint too
ALTER TABLE "recital_attendance"
  ALTER COLUMN "participation_status" SET DEFAULT 'absent';

-- 3. Create admin_permissions table
CREATE TABLE IF NOT EXISTS "admin_permissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "permission" text NOT NULL,
  "batch_id" uuid,
  "granted_by" uuid NOT NULL,
  "granted_at" timestamp with time zone DEFAULT now() NOT NULL,
  "revoked_at" timestamp with time zone,
  CONSTRAINT "admin_permissions_permission_check" CHECK (
    permission IN (
      'manage_users','manage_batches','manage_curriculum',
      'manage_platform_settings','view_all_results','conduct_recitals',
      'conduct_oral_exams','manage_examinations','publish_results','grant_permissions'
    )
  )
);

ALTER TABLE "admin_permissions"
  ADD CONSTRAINT "admin_permissions_user_id_users_id_fk"
  FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;

ALTER TABLE "admin_permissions"
  ADD CONSTRAINT "admin_permissions_granted_by_users_id_fk"
  FOREIGN KEY ("granted_by") REFERENCES "public"."users"("id");

ALTER TABLE "admin_permissions"
  ADD CONSTRAINT "admin_permissions_batch_id_batches_id_fk"
  FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS "admin_permissions_user_id_idx" ON "admin_permissions"("user_id");
CREATE INDEX IF NOT EXISTS "admin_permissions_permission_idx" ON "admin_permissions"("permission");

-- One active grant per (user, permission, batch). Postgres treats NULL batch_id
-- values as distinct here, so the route still pre-checks global grants.
CREATE UNIQUE INDEX IF NOT EXISTS "admin_permissions_grant_unique"
  ON "admin_permissions"("user_id", "permission", "batch_id");

-- Match the schema: grants always record who granted them
ALTER TABLE "admin_permissions" ALTER COLUMN "granted_by" SET NOT NULL;
