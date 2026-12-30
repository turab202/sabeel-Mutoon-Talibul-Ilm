-- Certificate templates
CREATE TABLE IF NOT EXISTS "certificate_templates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "title_en" text NOT NULL,
  "title_ar" text NOT NULL,
  "program_name" text NOT NULL DEFAULT 'Sabeelun Najaah',
  "orientation" text NOT NULL DEFAULT 'landscape',
  "status" text NOT NULL DEFAULT 'draft',
  "design" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "eligibility_config" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "auto_issue" boolean NOT NULL DEFAULT false,
  "created_by" uuid NOT NULL REFERENCES "users"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "certificate_templates_status_check" CHECK (status IN ('draft','published','archived')),
  CONSTRAINT "certificate_templates_orientation_check" CHECK (orientation IN ('landscape','portrait'))
);

-- Issued certificates
CREATE TABLE IF NOT EXISTS "issued_certificates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "certificate_number" text NOT NULL UNIQUE,
  "template_id" uuid NOT NULL REFERENCES "certificate_templates"("id"),
  "student_id" uuid NOT NULL REFERENCES "student_profiles"("id"),
  "batch_id" uuid NOT NULL REFERENCES "batches"("id"),
  "status" text NOT NULL DEFAULT 'issued',
  "issue_date" date NOT NULL,
  "published_at" timestamptz,
  "issued_by" uuid NOT NULL REFERENCES "users"("id"),
  "student_name_snapshot" text NOT NULL,
  "batch_name_snapshot" text NOT NULL,
  "program_name_snapshot" text NOT NULL,
  "completed_mutoon_snapshot" text[] DEFAULT '{}'::text[],
  "revoked_at" timestamptz,
  "revoked_by" uuid REFERENCES "users"("id"),
  "revocation_reason" text,
  "replaced_by_id" uuid REFERENCES "issued_certificates"("id"),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "issued_certificates_status_check" CHECK (status IN ('issued','published','revoked','replaced'))
);
