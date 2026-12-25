-- Migration 0004: no-op
-- All changes (admin_permissions table, recital_attendance constraint fix,
-- audio_submissions mark/due_date columns) were applied in migration 0003.
-- This entry exists to keep the drizzle-kit journal in sync with the schema
-- snapshot without re-running statements that are already in the database.
SELECT 1;
