# Phase 0 Implementation Plan — SABEEL Backend Infrastructure

Source of truth: `.agents/tasks/backend-architecture-plan.md` (v2.1), Sections 3, 5.2, 9.1, 10.
Worktree: `c:\Users\hasbi\Documents\GitHub\sabeel-Mutoon-Talibul-Ilm`
Constraint: do NOT touch `app/`, `components/`, `features/`, `services/`, `types/`, `next.config.ts`, or mock data. All new files live in `lib/`, `db/`, `.github/`, plus edits to `package.json` and `.env.example`. The existing Next.js build must still pass.

Note on existing deps: `@google/genai` is already in `package.json` and used by the app — leave it and every other existing dependency untouched. Only ADD the packages listed in item 1.

---

- [ ] 1. Add backend dependencies to package.json and install.
      Add to `dependencies`: `drizzle-orm`, `@neondatabase/serverless`, `postgres`, `bcryptjs`, `jose`, `@supabase/supabase-js`.
      Add to `devDependencies`: `drizzle-kit`, `@types/bcryptjs`.
      Do NOT add firebase or any other package. Keep all existing deps/scripts.
      Files: `package.json`, `package-lock.json` (via npm)
      Verify: `npm install` exits 0; `npm ls drizzle-orm drizzle-kit jose bcryptjs @supabase/supabase-js @neondatabase/serverless postgres @types/bcryptjs` lists all nine without "missing".

- [ ] 2. Update .env.example with all Section 9.1 variables.
      Keep existing `GEMINI_API_KEY` and `APP_URL` blocks intact. Add descriptive placeholder entries (comment + quoted placeholder, matching the existing style) for:
      - `JWT_PRIVATE_KEY` (RS256 private key PEM), `JWT_PUBLIC_KEY` (RS256 public key PEM), `SESSION_SECRET` (32-byte hex)
      - `DATABASE_URL` (Supabase pooled connection string), `DIRECT_DATABASE_URL` (direct connection string)
      - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server-side only), `NEXT_PUBLIC_SUPABASE_ANON_KEY`
      - `EMAIL_SMTP_HOST`, `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASSWORD`, `EMAIL_FROM`
      - `NEXT_PUBLIC_USE_MOCK_DATA` (placeholder value `MY_NEXT_PUBLIC_USE_MOCK_DATA`, e.g. "false in production, true keeps the mock-data demo")
      Files: `.env.example`
      Verify: visual diff — every variable above present exactly once, GEMINI_API_KEY and APP_URL still present; file has no real secrets.

- [ ] 3. Create lib/db.ts — Drizzle neon-http client.
      Use `drizzle-orm/neon-http`: `import { drizzle } from 'drizzle-orm/neon-http'; import { neon } from '@neondatabase/serverless';` — client `drizzle(neon(process.env.DATABASE_URL!), { schema })` with schema re-exported from `../db/schema` (item 6; until it exists this file is written together with it — see ordering note). Export the client as `db` and the schema.
      Files: `lib/db.ts`
      Verify: `npx tsc --noEmit` passes (after item 6 exists); `npm run build` passes.

- [ ] 4. Create lib/auth.ts — jose RS256 JWT + bcryptjs.
      Keys read from `process.env.JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (PEM strings). Exports:
      - `sign(payload: object): Promise<string>` — RS256, `SignJWT`, expiry 15 minutes (`15m`), issued-at now.
      - `verify(token: string): Promise<JWT payload object>` — `jwtVerify` with the public key; throws on invalid/expired (do not catch).
      - `hashPassword(plain: string): Promise<string>` — bcryptjs, cost 12.
      - `verifyPassword(plain: string, hash: string): Promise<boolean>`.
      Throw a clear error if either key env var is missing at call time (so build-time import is safe).
      Files: `lib/auth.ts`
      Verify: `npx tsc --noEmit` passes; `npm run build` passes.

- [ ] 5. Create lib/storage.ts — Supabase service-role storage helpers.
      Client: `createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)` with `{ auth: { persistSession: false } }`. Exports:
      - `getPresignedUploadUrl(bucket: string, path: string, expiresIn: number): Promise<{ uploadUrl: string; storageKey: string }>` — via `storage.from(bucket).createSignedUploadUrl(path)`; storageKey = the path.
      - `getSignedUrl(bucket: string, storageKey: string, expiresIn: number): Promise<string>` — via `createSignedUrl`.
      - `deleteFile(bucket: string, storageKey: string): Promise<void>` — via `.remove([storageKey])`.
      Files: `lib/storage.ts`
      Verify: `npx tsc --noEmit` passes.

- [ ] 6. Create db/schema/ — one file per domain, Drizzle pgTable definitions matching the architecture plan Section 3 exactly.
      Conventions: every `id` UUID `primaryKey().default(sql\`gen_random_uuid()\`)`; timestamps `timestamp('col', { withTimezone: true })` defaulting `sql\`now()\``; dates `date('col')`; numeric as `numeric('col', { precision: 5, scale: 2 })`; TEXT[] as `text('col').array()` with `sql\`'{}'\`` default where specified; jsonb; inet (`inet('ip_address')`). Column names snake_case exactly as in the plan. Include every index listed in the plan. FKs use `.references(() => table.id, { onDelete: '...' })` as specified; circular references between files (batches ↔ student_profiles etc.) use `AnyPgColumn` typed self/lazy references as Drizzle requires. Files and their tables (full column lists in the architecture doc, Sections 3.1–3.14):
      - `db/schema/users.ts` — `users` (email unique, password_hash, role CHECK ('student','teacher','admin'), full_name, is_active default true, created_at, updated_at, last_login_at, password_reset_token, password_reset_expires_at); `refresh_tokens` (user_id FK→users cascade, token_hash unique, expires_at, created_at, revoked_at; indexes on user_id, token_hash).
      - `db/schema/profiles.ts` — `student_profiles` (id PK+FK→users cascade, batch_id FK→batches NOT NULL, recital_group_id FK→recital_groups nullable, time_zone, enrolled_at date, status CHECK ('active','on_leave'), daily_thathbeet_streak int default 0, completed_assignments, total_assigned; indexes on batch_id, recital_group_id); `teacher_profiles` (id PK+FK→users, title, time_zone, focus_disciplines text[] default '{}'); `teacher_batch_assignments` (composite PK (teacher_id, batch_id), both FK cascade, assigned_at).
      - `db/schema/programs.ts` — `programs`; `mutoon_books` (discipline CHECK in the six listed values, level CHECK in three values, counts, summary, sample excerpt).
      - `db/schema/batches.ts` — `batches` (all columns incl. `weekly_thathbeet_override text NOT NULL DEFAULT 'inherit' CHECK ('inherit','enabled','disabled')`, `weekly_thathbeet_note`, study_days text[], audience_restriction CHECK ('sisters_only','brothers_only','open'), curriculum_texts text[], recital_slot_options jsonb, FKs to programs/teacher_profiles/mutoon_books); `batch_completed_mutoon` (composite PK, completed_at, order_index); `batch_scoring_configs` (batch_id PK FK cascade; all use_*/max_* columns with the doc defaults; `max_recital_sessions` int default 8; **`recital_calculation_method text NOT NULL DEFAULT 'sum' CHECK ('sum','average','convert_to_fixed')`**; **`recital_convert_target numeric(5,2) nullable`**; `exam_pass_percentage int NOT NULL DEFAULT 70 CHECK (1..100)`; updated_at).
      - `db/schema/courses.ts` — `courses` (unique (batch_id, mutoon_id), status CHECK ('active','completed','upcoming'), progress/cached counts); `lessons` (course_id FK cascade, mutoon_id, order_index, titles, assigned_portion); `lesson_materials` (lesson_id FK cascade, type CHECK ('arabic_text','pdf','book_photo','metn_audio','shaykh_audio','resource_note'), arabic_content, duration_seconds, storage_key, file_size_bytes bigint, file_size_label, page_reference, order_index); `student_lesson_completions` (composite PK (student_id, lesson_id), completed_at).
      - `db/schema/assignments.ts` — `assignments` (batch/course/mutoon FKs NOT NULL, lesson_id FK nullable, **`weekly_portion_id UUID FK→weekly_portion_packs.id nullable`**, category CHECK ('daily_thathbeet','new_memorization','weekly_thathbeet'), **`source text NOT NULL DEFAULT 'teacher_created' CHECK ('weekly_portion','teacher_created')`**, cadence CHECK ('daily','weekly_once'), title, portion_label, arabic_excerpt, assigned_date, day_label, week_start/end dates, due_date timestamptz, week_number, created_by FK→users, created_at; the four listed indexes); `study_schedules` (batch_id, course_id, **`weekly_thathbeet_course_id UUID FK→courses.id nullable`**, week_number, date, day_label, submission_deadline text, daily_thathbeet_portion, new_memorization_portion, weekly_thathbeet_portion nullable, shaykh_audio_title, created_at; unique (batch_id, date)); `weekly_portion_packs` (all columns as in §3.7 — teacher_name denormalized, photo_storage_key, arabic_text_slide, english_book_heading, audio/explanation title+storage_key+duration, explanation_notes, book_page_reference, published_at date, created_at).
      - `db/schema/submissions.ts` — `audio_submissions` (assignment_id FK NOT NULL, student_id, batch_id NOT NULL, category CHECK three values, mutoon_title, portion_label, **`status text NOT NULL DEFAULT 'not_submitted' CHECK ('not_submitted','submitted')`**, duration_seconds default 0, assigned_date, submission_date, submitted_at, recording_source CHECK ('browser_mic','audio_upload','none') default 'none', audio_storage_key nullable, **`audio_deleted_at timestamp nullable`**, attempt_number int default 1, created_at, updated_at; indexes incl. `submitted_at` for LRU and partial index on audio_storage_key WHERE NOT NULL).
      - `db/schema/recitals.ts` — `recital_groups` (batch_id FK, name, teacher_id, day_of_week, time_utc, display_schedule, time_zone, **`zoom_meeting_link text NOT NULL`**, created_at); `recital_sessions` (group_id FK, batch_id, date, time_label, revision_material, zoom_link NOT NULL, instructions, `max_recital_marks numeric(5,2) NOT NULL DEFAULT 2.5`, created/updated_at); `recital_attendance` (session_id FK cascade, student_id, `participation_status CHECK ('scheduled','attended','absent','excused') default 'scheduled'`, **`marks_awarded numeric(5,2) nullable`**, teacher_notes, timestamps; unique (session_id, student_id)).
      - `db/schema/examinations.ts` — `examinations` (batch_id, mutoon_id, title, type CHECK ('oral','written'), scheduled_date, time_slot, time_zone, `zoom_link nullable`, `google_form_url nullable`, availability_status CHECK ('upcoming','open','completed') default 'upcoming', timestamps); `examination_submissions` (examination_id FK, student_id, submission_status CHECK ('not_started','submitted','graded') default 'not_started', score_label, **`teacher_feedback text nullable`**, submitted_at, graded_at, graded_by FK→teacher_profiles; unique (examination_id, student_id)).
      - `db/schema/results.ts` — `student_result_records` (all §3.11 columns: student/batch/course FKs, mutoon_title, result_type CHECK ('weekly_result','assessment_result','final_result'), status CHECK ('draft','published') default 'draft', the five component-marks numerics (nullable), live_recital_sessions_attended int, total_marks/max_total_marks numeric(6,2) NOT NULL, combined exam columns, exam_pass_status CHECK ('pass','fail','not_applicable') default 'not_applicable', published_at date, published_by FK→users, teacher_remarks, updated_at); `weekly_result_records` (student/batch/course, mutoon_title, week_number, week_label, status default 'draft', per-component score/max pairs, `recital_attended boolean default false`, weekly_total/max numeric(6,2), teacher_feedback text NOT NULL DEFAULT '', published_at; unique (student_id, course_id, week_number)).
      - `db/schema/communication.ts` — `announcements` (category CHECK seven values, audience CHECK ('all','batch','teachers'), batch_id nullable, priority CHECK ('standard','important'), published_at date, expires_at, attachment fields, archived boolean, author_id FK, author_name, timestamps); `notifications` (recipient_user_id FK→users cascade, recipient_role, title, message, read_at, href NOT NULL; partial index on recipient_user_id WHERE read_at IS NULL).
      - `db/schema/registration.ts` — `registration_applications` (all §3.13 columns: reference_code unique, identity fields, gender CHECK ('female','male'), preferred_batch_id FK, levels, booleans, status CHECK six values default 'submitted', submitted_at, reviewer fields, timestamps); `waitlist_interest_records` (not defined in the plan's schema; derive from `types/domain.ts` `WaitlistInterestRecord`: id UUID, full_name, email, country, time_zone, preferred_level text, notes nullable, submitted_at date, created_at).
      - `db/schema/admin.ts` — `platform_settings` (id integer PK default 1 CHECK (id = 1) singleton, program_name, **`weekly_thathbeet_default_enabled boolean NOT NULL DEFAULT true`**, default_exam_pass_percentage default 70, default_max_recital_sessions default 8, allow_student_audio_upload default true, require_privacy_acknowledgment default true, **`storage_cleanup_threshold_percent integer NOT NULL DEFAULT 80`**, updated_at, updated_by FK→users); `audit_logs` (actor_id FK, actor_role, action, resource_type, resource_id UUID nullable, payload jsonb, `ip_address inet`, created_at).
      - `db/schema/index.ts` — `export *` re-export every table and every schema file.
      Files: `db/schema/*.ts` (14 domain files + index.ts)
      Verify: `npx tsc --noEmit` passes; `npm run build` passes.

- [ ] 7. Create drizzle.config.ts at project root.
      `import type { Config } from 'drizzle-kit';` export default object that `satisfies Config`: `schema: './db/schema/index.ts'`, `out: './db/migrations'`, `dialect: 'postgresql'`, `dbCredentials: { url: process.env.DIRECT_DATABASE_URL! }`.
      Files: `drizzle.config.ts`
      Verify: `npx tsc --noEmit` passes; `npx drizzle-kit generate` produces SQL in `db/migrations/` reflecting all tables (optional — requires no DB; record output if run).

- [ ] 8. Add db scripts to package.json (keep existing scripts).
      `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`, `"db:studio": "drizzle-kit studio"`.
      Files: `package.json`
      Verify: `npm run db:generate -- --help` or `npx drizzle-kit generate` runs without config errors.

- [ ] 9. Create lib/scoring.ts.
      Export `computeRecitalMarks(attendanceRows: { marksAwarded: number | null; participationStatus: string }[], method: 'sum' | 'average' | 'convert_to_fixed', maxRecitalMarks: number, convertTarget: number | null): number` implementing Section 3.5 pseudocode exactly: absent and excused rows contribute 0; only 'attended' rows' marks count. `sum` = total of all session marks capped at maxRecitalMarks; `average` = average over sessions with marks > 0, capped at maxRecitalMarks (0 if none); `convert_to_fixed` = (rawSum / maxPossibleRaw) × convertTarget where maxPossibleRaw follows the doc's formula (sessions × per-session max), 0 if convertTarget is null.
      Also export `isWeeklyThathbeetActive(batchOverride: 'inherit' | 'enabled' | 'disabled', platformDefault: boolean): boolean` per Section 5.2: 'enabled'→true, 'disabled'→false, 'inherit'→platformDefault.
      Files: `lib/scoring.ts`
      Verify: `npx tsc --noEmit` passes; `npm run build` passes.

- [ ] 10. Create lib/weekly-thathbeet.ts.
      `export { isWeeklyThathbeetActive } from './scoring';` (re-export, matching the architecture doc's §5.2 module).
      Files: `lib/weekly-thathbeet.ts`
      Verify: `npx tsc --noEmit` passes.

- [ ] 11. Create .github/workflows/ci.yml.
      Name `CI`; on push to `main` and `develop`, and pull_request targeting `main`. Single job (ubuntu-latest): `actions/checkout@v4`, `actions/setup-node@v4` with `node-version: 20` and `cache: npm`; `npm ci`; `npm run build` with env vars `DATABASE_URL`, `DIRECT_DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `SESSION_SECRET`, `APP_URL` (descriptive placeholder strings) and `NEXT_PUBLIC_USE_MOCK_DATA: 'true'` — all at job env level.
      Files: `.github/workflows/ci.yml`
      Verify: YAML parses (`npx yaml-lint` not required — visual check + local build already proves the commands); `npm run build` with those placeholder env vars set locally still succeeds.

- [ ] 12. Full verification sweep (record exact outputs).
      Run in order and record the exact terminal output of each in the FEAT findings: `npm install` (exit 0), `npm run build` (Next.js build succeeds, no type errors), `npx tsc --noEmit` (no output, exit 0). Fix any failure before claiming success. Confirm `git status` shows no modifications under `app/`, `components/`, `features/`, `services/`, `types/`, `next.config.ts`.
      Verify: all three commands exit 0; `git status` clean of forbidden paths.

## Ordering / dependencies

Items 1→2 are independent of each other but both must precede 3–10 (imports need installed packages; env names fix the contracts). Item 6 must exist before item 3 fully compiles (`lib/db.ts` imports `../db/schema`) — implement 6 and 3 together or 6 first. Items 4, 5, 9, 10 depend only on item 1. Item 7 depends on 6. Item 8 depends on 1. Item 11 depends on 8 (build command parity). Item 12 last.

## Decisions recorded

- **Drizzle client transport:** the deliverable mandates the neon-http driver (`drizzle-orm/neon-http` + `@neondatabase/serverless`) even though production DB is Supabase — implemented as specified; if Supabase's HTTP pooler later requires it, the `postgres` (pg driver) package is also installed as the direct-connection transport for drizzle-kit/migrations.
- **waitlist_interest_records:** the only table absent from the architecture plan's schema; columns derived from the existing `WaitlistInterestRecord` type in `types/domain.ts` (id, full_name, email, country, time_zone, preferred_level, notes, submitted_at, created_at).
- **Existing @google/genai dependency is kept:** the task forbids adding it, not removing what the app already uses; removing it would break the current build.
- **Two-feature split:** FEAT-001 = items 1–5, 7, 8 (deps, env, core libs, drizzle config, scripts); FEAT-002 = items 6, 9, 10, 11, 12 (schema, scoring, thathbeet, CI, full sweep). FEAT-002 depends on FEAT-001's installed packages.
