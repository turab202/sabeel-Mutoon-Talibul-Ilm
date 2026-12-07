# SABEEL — Backend Architecture and Implementation Plan

**Document version:** 2.1  
**Previous versions:** 1.0 (initial investigation), 2.0 (workflow corrections)  
**Updated:** All 8 open questions answered by program administrators. Requirements finalized.  
**Purpose:** Complete, developer-ready backend architecture plan for moving SABEEL from frontend-only mock data to a real, production-grade educational platform.

---

## Version History

| Version | Change |
|---|---|
| 1.0 | Initial investigation — full codebase read |
| 2.0 | Workflow corrections: teacher audio review removed, weekly lesson and recital workflows added |
| 2.1 | All 8 program administrator questions answered and integrated |

---

## v2.1 Change Summary

| Question | Answer | Architecture impact |
|---|---|---|
| Q1 — Recital marks | Individual per student | Already correct in v2.0. No change. |
| Q2 — Audio retention | Keep until storage pressure; delete oldest first | Remove 90-day hard delete. Replace with LRU storage cleanup job. Add `created_at` index on `audio_submissions`. |
| Q3 — New memorization | Weekly portions from admin + ad-hoc from teachers | Add `source` field to `assignments`: `'weekly_portion' \| 'teacher_created'`. Document auto-generation from weekly portion pack. |
| Q4 — Weekly thathbeet | Automatic every week by default; teachers can override per batch | Replace `weekly_thathbeet_enabled BOOLEAN` with `weekly_thathbeet_override TEXT CHECK IN ('inherit','enabled','disabled')`. Add `weekly_thathbeet_default_enabled` to `platform_settings`. |
| Q5 — Recital calculation | Sum, average, or convert to fixed total — admin-selectable | Add `recital_calculation_method` and `recital_convert_target` to `batch_scoring_configs`. Add `computeRecitalMarks()` server function. |
| Q6 — Teacher dashboard | All six data points required | Fully specify `GET /api/teacher/progress` response shape. |
| Q7 — Missed recital | Absent = 0 marks (same as excused) | Simplify scoring logic: only `attended` with `marks_awarded > 0` contributes to result. |
| Q8 — Zoom links | Three recital group links (developer-seeded, admin-editable). Oral exam links entered by admin before release. | Recital group links seeded in `scripts/seed-production.ts`. Exam links must be non-null before `availability_status` changes to `open`. |

---

## Table of Contents

1. [Frontend Architecture Assessment](#1-frontend-architecture-assessment)
2. [Recommended Backend Stack](#2-recommended-backend-stack)
3. [Database Schema Design](#3-database-schema-design)
4. [API Endpoint Plan](#4-api-endpoint-plan)
5. [Authentication and Authorization Design](#5-authentication-and-authorization-design)
6. [Audio and Document Storage](#6-audio-and-document-storage)
7. [Mock Data Migration Strategy](#7-mock-data-migration-strategy)
8. [Testing Strategy](#8-testing-strategy)
9. [Deployment Architecture](#9-deployment-architecture)
10. [Phased Implementation Roadmap](#10-phased-implementation-roadmap)
11. [Identified Gaps and Contradictions](#11-identified-gaps-and-contradictions)

---

## 1. Frontend Architecture Assessment

### 1.1 Data Flow Overview

The frontend is a Next.js 15 application (App Router). Every page that shows protected data consumes a single React Context provided by `features/authentication/SabeelProvider.tsx`. That context is populated on mount from `workspaceService.getInitialState()`, which returns all 20+ MOCK_* constants from `services/mock/data.ts` as plain in-memory arrays.

```
services/mock/data.ts
  └─ workspaceService.getInitialState()
       └─ SabeelProvider (useState for each domain array)
            └─ useSabeel() hook consumed by every page
```

There are no HTTP calls anywhere in the current codebase. All reads are array filter operations and all writes are `setState` mutations. The application resets to initial mock state on page reload.

### 1.2 Current Auth Simulation

`app/login/page.tsx` reads the email string and routes based on substring match:
- email contains `teacher` → `setActiveRole('teacher')` → redirect to `/teacher`
- email contains `admin` → `setActiveRole('admin')` → redirect to `/admin`
- anything else → `setActiveRole('student')` → redirect to `/student`

There is no token, no session, no cookie, and no server-side route protection. The `WorkspaceShell` component sets `activeRole` via a `useEffect` based on the route prefix, so navigating directly to `/teacher` without authentication succeeds in the demo.

### 1.3 SabeelProvider Mutations → Real API Calls Mapping

**Audio submission:**

| Mock mutation | Real API operation |
|---|---|
| `submitAudioMock` | `POST /api/submissions` — marks as `submitted`, no review workflow |

**Assignment and schedule (updated for Q3):**

| Mock mutation | Real API operation |
|---|---|
| `createAssignmentMock` | `POST /api/assignments` — `source: 'teacher_created'` |
| `createScheduleEntryMock` | `POST /api/schedules` |
| `pushWeeklyPortionMock` | `POST /api/weekly-portions` — auto-generates `new_memorization` assignment with `source: 'weekly_portion'` |

**Recital:**

| Mock mutation | Real API operation |
|---|---|
| `createRecitalGroupMock` | `POST /api/recital-groups` |
| `createRecitalSessionMock` | `POST /api/recital-sessions` |
| `updateRecitalSessionMock` | `PATCH /api/recital-sessions/:id` |

**Examination:**

| Mock mutation | Real API operation |
|---|---|
| `createExaminationMock` | `POST /api/examinations` |
| `gradeExaminationMock` | `PATCH /api/examinations/:id/grade` |

**Results:**

| Mock mutation | Real API operation |
|---|---|
| `updateBatchScoringConfigMock` | `PUT /api/batches/:id/scoring` |
| `upsertStudentResultMock` | `POST /api/results` |
| `publishBatchResultsMock` | `POST /api/results/publish` |
| `upsertWeeklyResultMock` | `POST /api/weekly-results` |
| `publishBatchWeeklyResultsMock` | `POST /api/weekly-results/publish` |

**Batch and curriculum:**

| Mock mutation | Real API operation |
|---|---|
| `createBatchMock` | `POST /api/batches` |
| `updateBatchMock` | `PUT /api/batches/:id` |
| `setBatchStatusMock` | `PATCH /api/batches/:id/status` |
| `createMutoonMock` | `POST /api/mutoon` |
| `createCourseMock` | `POST /api/courses` |
| `addLessonMaterialMock` | `POST /api/lessons` |

**People:**

| Mock mutation | Real API operation |
|---|---|
| `createStudentMock` | `POST /api/students` |
| `updateStudentMock` | `PUT /api/students/:id` |
| `createTeacherMock` | `POST /api/teachers` |
| `updateTeacherBatchesMock` | `PUT /api/teachers/:id/batches` |
| `updateStudentProfileMock` | `PUT /api/profile` |

**Communication:**

| Mock mutation | Real API operation |
|---|---|
| `publishAnnouncementMock` | `POST /api/announcements` |
| `updateAnnouncementMock` | `PATCH /api/announcements/:id` |
| `toggleArchiveAnnouncementMock` | `PATCH /api/announcements/:id/archive` |
| `markNotificationRead` | `PATCH /api/notifications/:id/read` |
| `markAllNotificationsRead` | `POST /api/notifications/mark-all-read` |
| `updatePlatformSettingsMock` | `PUT /api/settings` |

**Registration:**

| Mock mutation | Real API operation |
|---|---|
| `submitApplication` | `POST /api/registrations` |
| `submitWaitlistMock` | `POST /api/waitlist` |
| `updateApplicationStatusMock` | `PATCH /api/registrations/:id/status` |

**Removed — do not implement:**
- ~~`reviewSubmissionMock`~~ — teachers do not review audio recordings

### 1.4 Correct Understanding of Each Submission Category

**Daily Thathbeet:** Student records daily revision audio. Submitting counts as participation. Not listened to by anyone. Contributes to weekly result via submission count × weight.

**New Memorization:** Assigned weekly from the admin's weekly portion pack (`source: 'weekly_portion'`). Teachers may also add extra tasks (`source: 'teacher_created'`). One submission per week. Not listened to by anyone.

**Weekly Thathbeet:** Automatically available every week by default (platform-wide). Admins control the global schedule. Teachers can override per batch (enable or disable). Not listened to by anyone.

**Live Recital:** Weekly Zoom session. Teacher verifies memorization in real time and assigns individual marks per student. This is the only memorization check. Marks feed directly into results.

### 1.5 Components Ready vs. Needs Change

**Ready with minimal changes:** `AudioRecorder`, `AudioPlayer` (for learning materials), `app/status/page.tsx`, `app/register/page.tsx`.

**Needs structural changes:**
- `SabeelProvider.tsx` — refactor to React Query hooks
- `AudioRecorder.tsx` — add presigned upload flow, real duration detection
- `AudioPlayer.tsx` — add signed URL fetch for private materials
- Teacher submission pages — repurpose as count/status dashboards
- `app/login/page.tsx` — replace role-string pattern with real auth

---

## 2. Recommended Backend Stack

**Next.js API Routes** (same repo, `/app/api/`) + **Supabase** (PostgreSQL + Storage).

**Why Supabase for zero-budget launch:**
- Free tier: 500 MB database + 1 GB file storage
- Built-in PgBouncer connection pooler (required for Vercel serverless)
- S3-compatible storage with presigned URL support — audio bypasses Vercel entirely
- Single provider: one dashboard, one billing account
- Migration path: Supabase Pro ($25/month, 100 GB storage) when needed

**Audio upload architecture:** Browser uploads directly to Supabase Storage via presigned PUT URL — Vercel's 4.5 MB body limit is never involved.

**ORM:** Drizzle ORM — TypeScript-native schema, lightweight, generates reviewable SQL migrations.

---

## 3. Database Schema Design

All tables use PostgreSQL. `id` columns are UUID (`gen_random_uuid()`). All timestamps are `TIMESTAMPTZ` stored in UTC.

### 3.1 Users and Auth

#### `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `email` | `TEXT` | UNIQUE, NOT NULL | |
| `password_hash` | `TEXT` | NOT NULL | bcrypt, cost 12 |
| `role` | `TEXT` | NOT NULL, CHECK IN ('student','teacher','admin') | |
| `full_name` | `TEXT` | NOT NULL | |
| `is_active` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `last_login_at` | `TIMESTAMPTZ` | | |
| `password_reset_token` | `TEXT` | | Hashed |
| `password_reset_expires_at` | `TIMESTAMPTZ` | | |

#### `refresh_tokens`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `user_id` | `UUID` | FK → users.id ON DELETE CASCADE | |
| `token_hash` | `TEXT` | UNIQUE, NOT NULL | SHA-256 of token |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `revoked_at` | `TIMESTAMPTZ` | | Null = active |

**Indexes:** `ON refresh_tokens(user_id)`, `ON refresh_tokens(token_hash)`

---

### 3.2 Student and Teacher Profiles

#### `student_profiles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, FK → users.id ON DELETE CASCADE | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `recital_group_id` | `UUID` | FK → recital_groups.id | Nullable during onboarding |
| `time_zone` | `TEXT` | NOT NULL | IANA timezone |
| `enrolled_at` | `DATE` | NOT NULL | |
| `status` | `TEXT` | NOT NULL, CHECK IN ('active','on_leave') | |
| `daily_thathbeet_streak` | `INTEGER` | NOT NULL, DEFAULT 0 | Maintained by trigger |
| `completed_assignments` | `INTEGER` | NOT NULL, DEFAULT 0 | Cached count |
| `total_assigned` | `INTEGER` | NOT NULL, DEFAULT 0 | Cached count |

**Indexes:** `ON student_profiles(batch_id)`, `ON student_profiles(recital_group_id)`

#### `teacher_profiles`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK, FK → users.id ON DELETE CASCADE | |
| `title` | `TEXT` | NOT NULL | Display only |
| `time_zone` | `TEXT` | NOT NULL | |
| `focus_disciplines` | `TEXT[]` | NOT NULL, DEFAULT '{}' | Display only, not used for access control |

#### `teacher_batch_assignments`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `teacher_id` | `UUID` | FK → teacher_profiles.id ON DELETE CASCADE | |
| `batch_id` | `UUID` | FK → batches.id ON DELETE CASCADE | |
| `assigned_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Primary key:** `(teacher_id, batch_id)`

---

### 3.3 Program and Curriculum

#### `programs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `name` | `TEXT` | NOT NULL | |
| `arabic_name` | `TEXT` | NOT NULL | |
| `description` | `TEXT` | NOT NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

#### `mutoon_books`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `title` | `TEXT` | NOT NULL | |
| `arabic_title` | `TEXT` | NOT NULL | |
| `author` | `TEXT` | NOT NULL | |
| `arabic_author` | `TEXT` | NOT NULL | |
| `discipline` | `TEXT` | NOT NULL, CHECK IN ('Aqeedah','Hadith','Fiqh','Nahw','Mustalah','Adab') | |
| `level` | `TEXT` | NOT NULL, CHECK IN ('Foundational','Intermediate','Advanced') | |
| `total_sections` | `INTEGER` | NOT NULL | |
| `total_lines_or_items` | `INTEGER` | NOT NULL | |
| `summary` | `TEXT` | NOT NULL | |
| `sample_arabic_excerpt` | `TEXT` | | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### 3.4 Batches

#### `batches`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `program_id` | `UUID` | NOT NULL, FK → programs.id | |
| `code` | `TEXT` | UNIQUE, NOT NULL | e.g. "SN-B03" |
| `name` | `TEXT` | NOT NULL | |
| `arabic_name` | `TEXT` | NOT NULL | |
| `level` | `TEXT` | NOT NULL | |
| `start_date` | `DATE` | NOT NULL | |
| `time_zone` | `TEXT` | NOT NULL | |
| `status` | `TEXT` | NOT NULL, CHECK IN ('active','enrolling','completed') | |
| `lead_teacher_id` | `UUID` | FK → teacher_profiles.id | |
| `current_mutoon_id` | `UUID` | FK → mutoon_books.id | |
| `weekly_thathbeet_override` | `TEXT` | NOT NULL, DEFAULT 'inherit', CHECK IN ('inherit','enabled','disabled') | **Updated Q4.** 'inherit' = use platform default. 'enabled' = force on. 'disabled' = force off. |
| `weekly_thathbeet_note` | `TEXT` | | Explanation shown to students |
| `study_days` | `TEXT[]` | NOT NULL, DEFAULT '{}' | |
| `summary` | `TEXT` | NOT NULL | |
| `audience_restriction` | `TEXT` | CHECK IN ('sisters_only','brothers_only','open') | |
| `registration_deadline` | `DATE` | | |
| `supervisors` | `TEXT` | | |
| `curriculum_texts` | `TEXT[]` | DEFAULT '{}' | |
| `recital_slot_options` | `JSONB` | | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Weekly thathbeet effective value logic (server-side):**
```typescript
function isWeeklyThathbeetActive(batch: Batch, platformSettings: PlatformSettings): boolean {
  if (batch.weeklyThathbeetOverride === 'enabled') return true;
  if (batch.weeklyThathbeetOverride === 'disabled') return false;
  // 'inherit' — use platform default
  return platformSettings.weeklyThathbeetDefaultEnabled;
}
```

**Who can change `weekly_thathbeet_override`:**
- Admins: can set any value for any batch
- Teachers: can set `'enabled'` or `'disabled'` only for their assigned batches. Cannot set `'inherit'`.

#### `batch_completed_mutoon`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `batch_id` | `UUID` | FK → batches.id ON DELETE CASCADE | |
| `mutoon_id` | `UUID` | FK → mutoon_books.id ON DELETE RESTRICT | |
| `completed_at` | `DATE` | NOT NULL | |
| `order_index` | `INTEGER` | NOT NULL | |

**Primary key:** `(batch_id, mutoon_id)`

---

### 3.5 Batch Scoring Configuration

#### `batch_scoring_configs`

**Updated for Q5 — recital calculation method added.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `batch_id` | `UUID` | PK, FK → batches.id ON DELETE CASCADE | |
| `use_thathbeet` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `max_thathbeet` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 20 | |
| `use_new_memorization` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `max_new_memorization` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 20 | |
| `use_live_recital` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `max_live_recital` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 20 | |
| `max_recital_sessions` | `INTEGER` | NOT NULL, DEFAULT 8 | Maximum sessions per result period |
| `recital_calculation_method` | `TEXT` | NOT NULL, DEFAULT 'sum', CHECK IN ('sum','average','convert_to_fixed') | **New Q5.** How per-session marks are aggregated. |
| `recital_convert_target` | `NUMERIC(5,2)` | | **New Q5.** Used when `recital_calculation_method = 'convert_to_fixed'`. The fixed total to convert to. e.g. 20.00. Must be set when method = 'convert_to_fixed'. |
| `use_weekly_thathbeet` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | **Updated Q4.** Default TRUE since weekly thathbeet is on by default. |
| `max_weekly_thathbeet` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 10 | |
| `use_written_exam` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `max_written_exam` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 20 | |
| `use_oral_exam` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `max_oral_exam` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 10 | |
| `exam_pass_percentage` | `INTEGER` | NOT NULL, DEFAULT 70, CHECK (1 <= exam_pass_percentage AND exam_pass_percentage <= 100) | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Recital calculation logic (server-side `computeRecitalMarks`):**

```typescript
function computeRecitalMarks(
  attendanceRows: { marksAwarded: number | null; participationStatus: string }[],
  method: 'sum' | 'average' | 'convert_to_fixed',
  maxRecitalMarks: number,
  convertTarget: number | null
): number {
  // Q7: absent and excused both count as 0
  const marks = attendanceRows.map(r =>
    r.participationStatus === 'attended' ? (r.marksAwarded ?? 0) : 0
  );
  const sessionsWithMarks = marks.filter(m => m > 0);

  switch (method) {
    case 'sum':
      // Sum all session marks, capped at max_live_recital
      return Math.min(marks.reduce((a, b) => a + b, 0), maxRecitalMarks);

    case 'average':
      // Average of attended sessions (sessions with marks > 0)
      if (sessionsWithMarks.length === 0) return 0;
      const avg = sessionsWithMarks.reduce((a, b) => a + b, 0) / sessionsWithMarks.length;
      return Math.min(avg, maxRecitalMarks);

    case 'convert_to_fixed':
      // Sum of raw marks / maximum possible raw marks × target total
      if (!convertTarget) return 0;
      const rawSum = marks.reduce((a, b) => a + b, 0);
      const maxPossibleRaw = attendanceRows.length * (maxRecitalMarks / (attendanceRows.length || 1));
      return (rawSum / maxPossibleRaw) * convertTarget;
  }
}
```

**Admin UI requirement:** The admin must be able to select the calculation method and set `recital_convert_target` from the batch scoring configuration panel (`/admin/settings` or `/admin/batches/:id`).

---

### 3.6 Courses and Lessons

#### `courses`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `mutoon_id` | `UUID` | NOT NULL, FK → mutoon_books.id | |
| `teacher_id` | `UUID` | FK → teacher_profiles.id | |
| `title` | `TEXT` | NOT NULL | |
| `arabic_title` | `TEXT` | NOT NULL | |
| `status` | `TEXT` | NOT NULL, CHECK IN ('active','completed','upcoming') | |
| `progress_percent` | `INTEGER` | NOT NULL, DEFAULT 0 | |
| `completed_lessons` | `INTEGER` | NOT NULL, DEFAULT 0 | |
| `total_lessons` | `INTEGER` | NOT NULL, DEFAULT 0 | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Unique constraint:** `(batch_id, mutoon_id)` — one course per matn per batch.

#### `lessons`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id ON DELETE CASCADE | |
| `mutoon_id` | `UUID` | NOT NULL, FK → mutoon_books.id | |
| `order_index` | `INTEGER` | NOT NULL | |
| `title` | `TEXT` | NOT NULL | |
| `arabic_title` | `TEXT` | NOT NULL | |
| `assigned_portion` | `TEXT` | NOT NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

#### `lesson_materials`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `lesson_id` | `UUID` | NOT NULL, FK → lessons.id ON DELETE CASCADE | |
| `type` | `TEXT` | NOT NULL, CHECK IN ('arabic_text','pdf','book_photo','metn_audio','shaykh_audio','resource_note') | |
| `title` | `TEXT` | NOT NULL | |
| `description` | `TEXT` | | |
| `arabic_content` | `TEXT` | | For arabic_text type |
| `duration_seconds` | `INTEGER` | | For audio types |
| `storage_key` | `TEXT` | | Supabase Storage key |
| `file_size_bytes` | `BIGINT` | | |
| `file_size_label` | `TEXT` | | |
| `page_reference` | `TEXT` | | |
| `order_index` | `INTEGER` | NOT NULL, DEFAULT 0 | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Note:** `lesson_materials` holds **learning content only** (Shaykh audio, Matn text, PDFs). Completely separate from student audio submissions.

#### `student_lesson_completions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `student_id` | `UUID` | FK → student_profiles.id ON DELETE CASCADE | |
| `lesson_id` | `UUID` | FK → lessons.id ON DELETE CASCADE | |
| `completed_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Primary key:** `(student_id, lesson_id)`

---

### 3.7 Assignments and Schedules

#### `assignments`

**Updated for Q3 — `source` field added.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id | |
| `mutoon_id` | `UUID` | NOT NULL, FK → mutoon_books.id | |
| `lesson_id` | `UUID` | FK → lessons.id | Nullable for ad-hoc assignments |
| `weekly_portion_id` | `UUID` | FK → weekly_portion_packs.id | Set when `source = 'weekly_portion'` |
| `category` | `TEXT` | NOT NULL, CHECK IN ('daily_thathbeet','new_memorization','weekly_thathbeet') | |
| `source` | `TEXT` | NOT NULL, DEFAULT 'teacher_created', CHECK IN ('weekly_portion','teacher_created') | **New Q3.** Auto-generated from weekly portion pack, or manually created by teacher. |
| `cadence` | `TEXT` | NOT NULL, CHECK IN ('daily','weekly_once') | |
| `title` | `TEXT` | NOT NULL | |
| `portion_label` | `TEXT` | NOT NULL | |
| `arabic_excerpt` | `TEXT` | NOT NULL | |
| `assigned_date` | `DATE` | NOT NULL | |
| `day_label` | `TEXT` | | |
| `week_start_date` | `DATE` | | |
| `week_end_date` | `DATE` | | |
| `due_date` | `TIMESTAMPTZ` | NOT NULL | |
| `week_number` | `INTEGER` | NOT NULL | |
| `created_by` | `UUID` | FK → users.id | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Weekly portion auto-generation trigger:** When an admin or teacher publishes a `weekly_portion_pack`, the API automatically creates one `new_memorization` assignment with `source = 'weekly_portion'` for the batch, linked via `weekly_portion_id`. Teachers can also create additional `new_memorization` assignments with `source = 'teacher_created'` at any time.

**Weekly thathbeet assignment creation:** The API checks `isWeeklyThathbeetActive(batch, settings)` before creating. If the effective value is false, the assignment is rejected.

**Indexes:** `ON assignments(batch_id, assigned_date)`, `ON assignments(batch_id, category)`, `ON assignments(week_number, batch_id)`, `ON assignments(weekly_portion_id)`

---

#### `study_schedules`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id | Main daily course |
| `weekly_thathbeet_course_id` | `UUID` | FK → courses.id | For when weekly thathbeet covers a different (completed) course |
| `week_number` | `INTEGER` | NOT NULL | |
| `date` | `DATE` | NOT NULL | |
| `day_label` | `TEXT` | NOT NULL | |
| `submission_deadline` | `TEXT` | NOT NULL | Display string |
| `daily_thathbeet_portion` | `TEXT` | NOT NULL | |
| `new_memorization_portion` | `TEXT` | NOT NULL | |
| `weekly_thathbeet_portion` | `TEXT` | | Null only if disabled for this batch |
| `shaykh_audio_title` | `TEXT` | NOT NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Unique constraint:** `(batch_id, date)` — one entry per batch per day.

---

#### `weekly_portion_packs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id | |
| `mutoon_id` | `UUID` | NOT NULL, FK → mutoon_books.id | |
| `week_number` | `INTEGER` | NOT NULL | |
| `title` | `TEXT` | NOT NULL | |
| `portion_label` | `TEXT` | NOT NULL | |
| `published_at` | `DATE` | NOT NULL | |
| `teacher_name` | `TEXT` | NOT NULL | Intentionally denormalized |
| `photo_storage_key` | `TEXT` | | |
| `arabic_text_slide` | `TEXT` | NOT NULL | |
| `english_book_heading` | `TEXT` | | |
| `audio_title` | `TEXT` | NOT NULL | |
| `audio_storage_key` | `TEXT` | | Matn recitation — played by AudioPlayer |
| `audio_duration_seconds` | `INTEGER` | NOT NULL | |
| `explanation_audio_title` | `TEXT` | | |
| `explanation_audio_storage_key` | `TEXT` | | Shaykh explanation — played by AudioPlayer |
| `explanation_audio_duration_seconds` | `INTEGER` | | |
| `explanation_notes` | `TEXT` | NOT NULL | |
| `book_page_reference` | `TEXT` | | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### 3.8 Audio Submissions (Count-Only)

Teachers do not listen to or review student recordings. Submissions are participation records. Memorization is verified at the weekly live recital.

#### `audio_submissions`

**Updated for Q2 — LRU deletion policy replaces 90-day hard delete.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `assignment_id` | `UUID` | NOT NULL, FK → assignments.id | |
| `student_id` | `UUID` | NOT NULL, FK → student_profiles.id | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | Denormalized |
| `category` | `TEXT` | NOT NULL, CHECK IN ('daily_thathbeet','new_memorization','weekly_thathbeet') | |
| `mutoon_title` | `TEXT` | NOT NULL | Denormalized display |
| `portion_label` | `TEXT` | NOT NULL | Denormalized display |
| `status` | `TEXT` | NOT NULL, DEFAULT 'not_submitted', CHECK IN ('not_submitted','submitted') | Two states only |
| `duration_seconds` | `INTEGER` | NOT NULL, DEFAULT 0 | |
| `assigned_date` | `DATE` | | |
| `submission_date` | `DATE` | | |
| `submitted_at` | `TIMESTAMPTZ` | | |
| `recording_source` | `TEXT` | NOT NULL, DEFAULT 'none', CHECK IN ('browser_mic','audio_upload','none') | |
| `audio_storage_key` | `TEXT` | | Supabase Storage key — may be NULL after LRU deletion |
| `audio_deleted_at` | `TIMESTAMPTZ` | | Set when LRU cleanup deletes the audio file. Submission record is preserved; only the audio file is removed. |
| `attempt_number` | `INTEGER` | NOT NULL, DEFAULT 1 | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Status transitions:**
```
not_submitted → submitted   (student submits — final state)
submitted → submitted       (resubmission; attempt_number++; new audio_storage_key)
```

**Audio deletion policy (Q2):** Audio files in `student-submissions` bucket are deleted by an LRU cleanup job when storage usage exceeds 80% of available capacity. Deletion order: oldest `submitted_at` first. When a file is deleted, `audio_storage_key` is set to NULL and `audio_deleted_at` is set. The submission row is never deleted — only the audio file. The student's submission history and counts remain intact.

**Indexes:** `ON audio_submissions(student_id)`, `ON audio_submissions(batch_id, assigned_date)`, `ON audio_submissions(batch_id, category, submission_date)`, `ON audio_submissions(submitted_at)` — for LRU ordering, `ON audio_submissions(audio_storage_key) WHERE audio_storage_key IS NOT NULL` — for cleanup job.

---

### 3.9 Recitals ← Primary Memorization Check

#### `recital_groups`

**Updated for Q8 — Zoom links developer-seeded, admin-editable.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `name` | `TEXT` | NOT NULL | |
| `teacher_id` | `UUID` | FK → teacher_profiles.id | |
| `day_of_week` | `TEXT` | NOT NULL | |
| `time_utc` | `TEXT` | NOT NULL | |
| `display_schedule` | `TEXT` | NOT NULL | |
| `time_zone` | `TEXT` | NOT NULL | |
| `zoom_meeting_link` | `TEXT` | NOT NULL | Seeded by developers from real program URLs. Editable by admins via `/admin/recitals`. Never auto-generated. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

#### `recital_sessions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `group_id` | `UUID` | NOT NULL, FK → recital_groups.id | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | Denormalized |
| `date` | `DATE` | NOT NULL | |
| `time_label` | `TEXT` | NOT NULL | |
| `revision_material` | `TEXT` | NOT NULL | What is being recited |
| `zoom_link` | `TEXT` | NOT NULL | Copied from group at session creation — stored verbatim |
| `instructions` | `TEXT` | | |
| `max_recital_marks` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 2.5 | Default marks for this session |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

#### `recital_attendance`

**Updated for Q1 (individual marks) and Q7 (absent = 0).**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `session_id` | `UUID` | NOT NULL, FK → recital_sessions.id ON DELETE CASCADE | |
| `student_id` | `UUID` | NOT NULL, FK → student_profiles.id | |
| `participation_status` | `TEXT` | NOT NULL, DEFAULT 'scheduled', CHECK IN ('scheduled','attended','absent','excused') | |
| `marks_awarded` | `NUMERIC(5,2)` | | Individual mark for this student this session. Null until teacher records. Only meaningful when status = 'attended'. |
| `teacher_notes` | `TEXT` | | Qualitative per-student notes from recital teacher |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Unique constraint:** `(session_id, student_id)`

**Scoring rule (Q7):** When aggregating recital marks for results, any row where `participation_status IN ('absent', 'excused')` contributes 0 marks, regardless of `marks_awarded`. Only `attended` rows with `marks_awarded > 0` contribute.

---

### 3.10 Examinations

#### `examinations`

**Updated for Q8 — oral exam Zoom links entered by admin before release.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `mutoon_id` | `UUID` | NOT NULL, FK → mutoon_books.id | |
| `title` | `TEXT` | NOT NULL | |
| `type` | `TEXT` | NOT NULL, CHECK IN ('oral','written') | |
| `scheduled_date` | `DATE` | NOT NULL | |
| `time_slot` | `TEXT` | NOT NULL | |
| `time_zone` | `TEXT` | NOT NULL | |
| `zoom_link` | `TEXT` | | Entered by admin via dashboard. Required for oral type before status = 'open'. |
| `google_form_url` | `TEXT` | | Entered by admin via dashboard. Required for written type before status = 'open'. |
| `availability_status` | `TEXT` | NOT NULL, DEFAULT 'upcoming', CHECK IN ('upcoming','open','completed') | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Constraint enforced at API level:** `availability_status` cannot change from `upcoming` to `open` when:
- `type = 'oral'` and `zoom_link IS NULL`
- `type = 'written'` and `google_form_url IS NULL`

#### `examination_submissions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `examination_id` | `UUID` | NOT NULL, FK → examinations.id | |
| `student_id` | `UUID` | NOT NULL, FK → student_profiles.id | |
| `submission_status` | `TEXT` | NOT NULL, DEFAULT 'not_started', CHECK IN ('not_started','submitted','graded') | |
| `score_label` | `TEXT` | | e.g. "18 / 20" |
| `teacher_feedback` | `TEXT` | | Exam-specific feedback — legitimate, distinct from audio review |
| `submitted_at` | `TIMESTAMPTZ` | | |
| `graded_at` | `TIMESTAMPTZ` | | |
| `graded_by` | `UUID` | FK → teacher_profiles.id | |

**Unique constraint:** `(examination_id, student_id)`

---

### 3.11 Results

#### `student_result_records`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `student_id` | `UUID` | NOT NULL, FK → student_profiles.id | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id | |
| `mutoon_title` | `TEXT` | NOT NULL | Denormalized |
| `result_type` | `TEXT` | NOT NULL, CHECK IN ('weekly_result','assessment_result','final_result') | |
| `status` | `TEXT` | NOT NULL, DEFAULT 'draft', CHECK IN ('draft','published') | |
| `thathbeet_marks` | `NUMERIC(5,2)` | | From submission counts |
| `new_memorization_marks` | `NUMERIC(5,2)` | | From submission counts |
| `live_recital_marks` | `NUMERIC(5,2)` | | Computed by `computeRecitalMarks()` using batch's `recital_calculation_method` |
| `live_recital_sessions_attended` | `INTEGER` | | |
| `weekly_thathbeet_marks` | `NUMERIC(5,2)` | | Null if not applicable |
| `written_exam_marks` | `NUMERIC(5,2)` | | From examination_submissions |
| `oral_exam_marks` | `NUMERIC(5,2)` | | From examination_submissions |
| `total_marks` | `NUMERIC(6,2)` | NOT NULL | Server-computed |
| `max_total_marks` | `NUMERIC(6,2)` | NOT NULL | Server-computed |
| `combined_exam_score` | `NUMERIC(5,2)` | | |
| `max_combined_exam_score` | `NUMERIC(5,2)` | NOT NULL | |
| `exam_percentage` | `INTEGER` | | |
| `exam_pass_status` | `TEXT` | NOT NULL, DEFAULT 'not_applicable', CHECK IN ('pass','fail','not_applicable') | |
| `published_at` | `DATE` | | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `published_by` | `UUID` | FK → users.id | |
| `teacher_remarks` | `TEXT` | | Overall result remarks |

#### `weekly_result_records`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `student_id` | `UUID` | NOT NULL, FK → student_profiles.id | |
| `batch_id` | `UUID` | NOT NULL, FK → batches.id | |
| `course_id` | `UUID` | NOT NULL, FK → courses.id | |
| `mutoon_title` | `TEXT` | NOT NULL | |
| `week_number` | `INTEGER` | NOT NULL | |
| `week_label` | `TEXT` | NOT NULL | |
| `status` | `TEXT` | NOT NULL, DEFAULT 'draft', CHECK IN ('draft','published') | |
| `daily_thathbeet_score` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 0 | |
| `daily_thathbeet_max` | `NUMERIC(5,2)` | NOT NULL | |
| `new_memorization_score` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 0 | |
| `new_memorization_max` | `NUMERIC(5,2)` | NOT NULL | |
| `weekly_thathbeet_score` | `NUMERIC(5,2)` | | Null if not applicable |
| `weekly_thathbeet_max` | `NUMERIC(5,2)` | | |
| `live_recital_score` | `NUMERIC(5,2)` | NOT NULL, DEFAULT 0 | Computed by `computeRecitalMarks()` |
| `live_recital_max` | `NUMERIC(5,2)` | NOT NULL | |
| `recital_attended` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | |
| `weekly_total` | `NUMERIC(6,2)` | NOT NULL | |
| `weekly_max` | `NUMERIC(6,2)` | NOT NULL | |
| `teacher_feedback` | `TEXT` | NOT NULL, DEFAULT '' | Overall weekly feedback |
| `published_at` | `DATE` | | |

**Unique constraint:** `(student_id, course_id, week_number)`

---

### 3.12 Communication

#### `announcements`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `title` | `TEXT` | NOT NULL | |
| `body` | `TEXT` | NOT NULL | |
| `category` | `TEXT` | CHECK IN ('general_notice','weekly_schedule','results_published','exam_announcement','live_recital_notice','mutoon_update','other') | |
| `audience` | `TEXT` | NOT NULL, CHECK IN ('all','batch','teachers') | |
| `batch_id` | `UUID` | FK → batches.id | |
| `priority` | `TEXT` | NOT NULL, CHECK IN ('standard','important') | |
| `published_at` | `DATE` | NOT NULL | |
| `expires_at` | `DATE` | | |
| `attachment_title` | `TEXT` | | |
| `attachment_url` | `TEXT` | | |
| `archived` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | |
| `author_id` | `UUID` | FK → users.id | |
| `author_name` | `TEXT` | NOT NULL | Denormalized |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

#### `notifications`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `recipient_user_id` | `UUID` | NOT NULL, FK → users.id ON DELETE CASCADE | |
| `recipient_role` | `TEXT` | NOT NULL | |
| `title` | `TEXT` | NOT NULL | |
| `message` | `TEXT` | NOT NULL | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `read_at` | `TIMESTAMPTZ` | | Null = unread |
| `href` | `TEXT` | NOT NULL | Frontend navigation path |

**Partial index:** `ON notifications(recipient_user_id) WHERE read_at IS NULL`

---

### 3.13 Registration

#### `registration_applications`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `reference_code` | `TEXT` | UNIQUE, NOT NULL | e.g. "SN-2026-0418" |
| `full_name` | `TEXT` | NOT NULL | |
| `email` | `TEXT` | NOT NULL | |
| `phone` | `TEXT` | NOT NULL | |
| `age` | `TEXT` | | |
| `gender` | `TEXT` | CHECK IN ('female','male') | |
| `nationality` | `TEXT` | | |
| `country` | `TEXT` | NOT NULL | |
| `time_zone` | `TEXT` | NOT NULL | |
| `preferred_batch_id` | `UUID` | FK → batches.id | |
| `recital_group_preference` | `TEXT` | | |
| `arabic_reading_level` | `TEXT` | NOT NULL | |
| `prior_mutoon_experience` | `TEXT` | NOT NULL | |
| `motivation` | `TEXT` | | |
| `weekly_commitment_hours` | `TEXT` | NOT NULL | |
| `agreed_expectations` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | |
| `agreed_privacy_covenant` | `BOOLEAN` | NOT NULL, DEFAULT FALSE | |
| `status` | `TEXT` | NOT NULL, DEFAULT 'submitted', CHECK IN ('submitted','under_review','interview_scheduled','accepted','waitlisted','declined') | |
| `submitted_at` | `DATE` | NOT NULL | |
| `assigned_batch_name` | `TEXT` | | |
| `reviewer_notes` | `TEXT` | | |
| `reviewed_by` | `UUID` | FK → users.id | |
| `reviewed_at` | `TIMESTAMPTZ` | | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

---

### 3.14 Platform Settings and Audit

#### `platform_settings`

**Updated for Q4 — `weekly_thathbeet_default_enabled` added.**

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `INTEGER` | PK, DEFAULT 1, CHECK (id = 1) | Singleton |
| `program_name` | `TEXT` | NOT NULL | |
| `weekly_thathbeet_default_enabled` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | **New Q4.** Platform-wide default. Batches with `override = 'inherit'` use this. |
| `default_exam_pass_percentage` | `INTEGER` | NOT NULL, DEFAULT 70 | |
| `default_max_recital_sessions` | `INTEGER` | NOT NULL, DEFAULT 8 | |
| `allow_student_audio_upload` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `require_privacy_acknowledgment` | `BOOLEAN` | NOT NULL, DEFAULT TRUE | |
| `storage_cleanup_threshold_percent` | `INTEGER` | NOT NULL, DEFAULT 80 | **New Q2.** Trigger LRU audio cleanup when storage exceeds this % of capacity. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |
| `updated_by` | `UUID` | FK → users.id | |

#### `audit_logs`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | PK | |
| `actor_id` | `UUID` | FK → users.id | |
| `actor_role` | `TEXT` | NOT NULL | |
| `action` | `TEXT` | NOT NULL | |
| `resource_type` | `TEXT` | NOT NULL | |
| `resource_id` | `UUID` | | |
| `payload` | `JSONB` | | Before/after snapshot |
| `ip_address` | `INET` | | |
| `created_at` | `TIMESTAMPTZ` | NOT NULL, DEFAULT now() | |

**Operations requiring audit log entries:** publish results, change `weekly_thathbeet_override`, change application status, create/update examination URLs, change batch status, student batch transfer, platform settings changes, teacher batch reassignment, recital marks entry.

---

## 4. API Endpoint Plan

### 4.1 Authentication

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Email + password → JWT + refresh cookie |
| `POST` | `/api/auth/refresh` | Exchange refresh token for new access token |
| `POST` | `/api/auth/logout` | Revoke refresh token |
| `POST` | `/api/auth/forgot-password` | Send reset email (rate-limited) |
| `POST` | `/api/auth/reset-password` | Validate token + set new password |
| `GET` | `/api/auth/me` | Current user identity |

### 4.2 Public (Registration and Waitlist)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/program` | Program metadata |
| `GET` | `/api/batches?status=enrolling` | Enrolling batches |
| `POST` | `/api/registrations` | Submit application |
| `GET` | `/api/registrations/lookup` | Status check by reference code or email |
| `POST` | `/api/waitlist` | Waitlist interest |

### 4.3 Student Endpoints

All enforce `student_id = JWT.sub`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/student/profile` | Profile + batch info + weekly thathbeet effective status |
| `PUT` | `/api/student/profile` | Update name + timezone |
| `GET` | `/api/student/assignments` | Current week — weekly thathbeet gated by effective value |
| `GET` | `/api/student/assignments/:date` | Assignments for specific date |
| `GET` | `/api/student/submissions` | Own submission history |
| `POST` | `/api/student/submissions` | Submit audio (storage key + duration) → status = 'submitted' |
| `GET` | `/api/student/courses` | Courses for batch |
| `GET` | `/api/student/lessons/:courseId` | Lessons + materials |
| `POST` | `/api/student/lessons/:id/complete` | Toggle completion |
| `GET` | `/api/student/schedule` | Study schedule |
| `GET` | `/api/student/weekly-portions` | Weekly portion packs |
| `GET` | `/api/student/recitals` | Own group sessions + individual attendance + marks |
| `GET` | `/api/student/examinations` | Active exams for batch |
| `PATCH` | `/api/student/examinations/:id/submit` | Mark written exam submitted |
| `GET` | `/api/student/results` | Own published results |
| `GET` | `/api/student/weekly-results` | Own published weekly results |
| `GET` | `/api/student/announcements` | Batch + all-audience announcements |
| `GET` | `/api/student/notifications` | Own notifications |
| `PATCH` | `/api/student/notifications/:id/read` | Mark read |
| `POST` | `/api/student/notifications/mark-all-read` | Mark all read |
| `GET` | `/api/student/batch` | Batch details (non-sensitive) |

### 4.4 Teacher Endpoints

All enforce `batch_id = ANY(JWT.teacherBatchIds)`.

**Updated for Q6 — `/api/teacher/progress` fully specified.**

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/teacher/profile` | Profile + assigned batches |
| `GET` | `/api/teacher/batches` | Assigned batches |
| `GET` | `/api/teacher/students` | Students in assigned batches |
| `GET` | `/api/teacher/progress` | **Q6 — Full teacher dashboard data (see below)** |
| `GET` | `/api/teacher/assignments` | Assignments for assigned batches |
| `POST` | `/api/teacher/assignments` | Create assignment (`source: 'teacher_created'`) |
| `PATCH` | `/api/teacher/batches/:id/weekly-thathbeet` | **Q4** — Set `weekly_thathbeet_override` to `'enabled'` or `'disabled'` for assigned batch |
| `GET` | `/api/teacher/schedules` | Study schedules |
| `POST` | `/api/teacher/schedules` | Create schedule entry |
| `GET` | `/api/teacher/weekly-portions` | Weekly portion packs |
| `POST` | `/api/teacher/weekly-portions` | Publish portion pack → auto-creates `new_memorization` assignment |
| `GET` | `/api/teacher/recital-groups` | Recital groups |
| `POST` | `/api/teacher/recital-groups` | Create recital group |
| `GET` | `/api/teacher/recital-sessions` | Sessions |
| `POST` | `/api/teacher/recital-sessions` | Schedule session |
| `PATCH` | `/api/teacher/recital-sessions/:id` | Update session |
| `GET` | `/api/teacher/recital-sessions/:id/attendance` | Attendance list |
| `PUT` | `/api/teacher/recital-sessions/:id/attendance` | Record individual marks per student |
| `GET` | `/api/teacher/examinations` | Examinations |
| `POST` | `/api/teacher/examinations` | Create examination |
| `PATCH` | `/api/teacher/examinations/:id/grade` | Grade student examination |
| `GET` | `/api/teacher/results` | Result records |
| `POST` | `/api/teacher/results` | Create/update result |
| `POST` | `/api/teacher/results/publish` | Publish draft results |
| `GET` | `/api/teacher/weekly-results` | Weekly results |
| `POST` | `/api/teacher/weekly-results` | Create/update weekly result |
| `POST` | `/api/teacher/weekly-results/publish` | Publish weekly results |
| `GET` | `/api/teacher/notifications` | Teacher notifications |
| `PATCH` | `/api/teacher/notifications/:id/read` | Mark read |

**`GET /api/teacher/progress` response shape (Q6 — all six items):**

```typescript
{
  batchId: string;
  batchCode: string;
  today: {
    date: string;                         // 1. Daily submission status
    dailyThathbeetSubmitted: number;
    dailyThathbeetTotal: number;
    newMemorizationSubmitted: number;
    newMemorizationTotal: number;
    weeklyThathbeetSubmitted: number | null; // null if not applicable
    weeklyThathbeetTotal: number | null;
    nonSubmitters: {                       // 5. Non-submitters list
      studentId: string;
      fullName: string;
      missedCategories: string[];
    }[];
  };
  currentWeek: {
    weekNumber: number;
    portions: {                            // 6. Current memorization and revision portions
      dailyThathbeetPortion: string;
      newMemorizationPortion: string;
      weeklyThathbeetPortion: string | null;
    };
    recitalSession: {                      // 3. Weekly recital marks
      sessionId: string | null;
      date: string | null;
      zoomLink: string | null;
      attendanceRecorded: boolean;
    };
  };
  students: {                              // 2. Individual submission history and streaks
    studentId: string;
    fullName: string;
    streak: number;
    weeklySubmissions: {
      date: string;
      dailySubmitted: boolean;
      newMemSubmitted: boolean;
      weeklyThathbeetSubmitted: boolean | null;
    }[];
    lastRecitalMark: number | null;        // 3. Per-student recital marks
    lastRecitalStatus: string | null;
  }[];
  batchStats: {                            // 4. Batch statistics and progress
    totalStudents: number;
    activeStudents: number;
    averageStreak: number;
    submissionRateThisWeek: number;        // percentage
    recitalAttendanceRate: number;         // percentage last 4 sessions
  };
}
```

### 4.5 Admin Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/students` | All students |
| `POST` | `/api/admin/students` | Create student account |
| `PUT` | `/api/admin/students/:id` | Update student |
| `GET` | `/api/admin/teachers` | All teachers |
| `POST` | `/api/admin/teachers` | Create teacher account |
| `PUT` | `/api/admin/teachers/:id/batches` | Update teacher batch assignments |
| `GET` | `/api/admin/batches` | All batches |
| `POST` | `/api/admin/batches` | Create batch + scoring config |
| `PUT` | `/api/admin/batches/:id` | Update batch including `weekly_thathbeet_override` |
| `PATCH` | `/api/admin/batches/:id/status` | Change status |
| `GET` | `/api/admin/batches/:id/scoring` | Scoring config |
| `PUT` | `/api/admin/batches/:id/scoring` | Update scoring config (includes recital method) |
| `GET` | `/api/admin/mutoon` | Mutoon catalog |
| `POST` | `/api/admin/mutoon` | Add mutoon book |
| `GET` | `/api/admin/courses` | All courses |
| `POST` | `/api/admin/courses` | Create course |
| `GET` | `/api/admin/lessons` | Lessons by course |
| `POST` | `/api/admin/lessons` | Create lesson + materials |
| `GET` | `/api/admin/assignments` | All assignments |
| `POST` | `/api/admin/assignments` | Create assignment |
| `GET` | `/api/admin/schedules` | All schedules |
| `POST` | `/api/admin/schedules` | Create schedule entry |
| `GET` | `/api/admin/weekly-portions` | All weekly portion packs |
| `POST` | `/api/admin/weekly-portions` | Publish portion pack → auto-creates assignment |
| `GET` | `/api/admin/examinations` | All examinations |
| `POST` | `/api/admin/examinations` | Create examination (URL optional at creation) |
| `PUT` | `/api/admin/examinations/:id` | Update — enter real Zoom/Forms URL here |
| `PATCH` | `/api/admin/examinations/:id/status` | Change availability (blocked if URL missing) |
| `PATCH` | `/api/admin/examinations/:id/grade` | Grade student |
| `GET` | `/api/admin/submissions` | Submission counts per batch/category/date |
| `GET` | `/api/admin/recital-groups` | All groups |
| `PUT` | `/api/admin/recital-groups/:id` | Update Zoom link |
| `GET` | `/api/admin/recital-sessions` | All sessions |
| `GET` | `/api/admin/results` | All results |
| `POST` | `/api/admin/results/publish` | Bulk publish |
| `GET` | `/api/admin/weekly-results` | All weekly results |
| `POST` | `/api/admin/weekly-results/publish` | Bulk publish |
| `GET` | `/api/admin/registrations` | All applications |
| `PATCH` | `/api/admin/registrations/:id/status` | Update status |
| `GET` | `/api/admin/announcements` | All announcements |
| `POST` | `/api/admin/announcements` | Publish announcement |
| `PUT` | `/api/admin/announcements/:id` | Update announcement |
| `PATCH` | `/api/admin/announcements/:id/archive` | Toggle archive |
| `GET` | `/api/admin/notifications` | Admin notifications |
| `GET` | `/api/admin/reports` | Aggregate statistics |
| `GET` | `/api/admin/settings` | Platform settings |
| `PUT` | `/api/admin/settings` | Update (includes `weekly_thathbeet_default_enabled`, `storage_cleanup_threshold_percent`) |

### 4.6 File/Audio Endpoints

| Method | Path | Roles | Description |
|---|---|---|---|
| `POST` | `/api/files/presigned-upload` | student, teacher, admin | Presigned PUT URL for direct Supabase upload |
| `GET` | `/api/files/signed-url/:storageKey` | Authenticated, authorized | Time-limited signed URL for private materials |
| `DELETE` | `/api/files/:storageKey` | admin | Delete file |
| `GET` | `/api/files/storage-stats` | admin | Current storage usage vs. capacity |

---

## 5. Authentication and Authorization Design

### 5.1 JWT Strategy

- **Access token:** RS256 JWT, 15 minutes.
  - Payload: `{ sub: userId, role, batchId?: string, teacherBatchIds?: string[], iat, exp }`
- **Refresh token:** 30-day opaque, `httpOnly; Secure; SameSite=Strict` cookie. Hash in `refresh_tokens`.
- No DB query needed to validate access token.

### 5.2 Weekly Thathbeet Authorization (Q4 Updated)

```typescript
// lib/weekly-thathbeet.ts
export function isWeeklyThathbeetActive(
  batchOverride: 'inherit' | 'enabled' | 'disabled',
  platformDefault: boolean
): boolean {
  if (batchOverride === 'enabled') return true;
  if (batchOverride === 'disabled') return false;
  return platformDefault; // 'inherit'
}
```

**Who can override:**
- Admin: `PUT /api/admin/batches/:id` — can set `inherit`, `enabled`, or `disabled`
- Teacher: `PATCH /api/teacher/batches/:id/weekly-thathbeet` — can set `enabled` or `disabled` for assigned batch only. Cannot set `inherit` (that is an admin-only reset).

### 5.3 Batch Scoping

- Students: every query includes `WHERE student_id = JWT.sub`
- Teachers: every query includes `WHERE batch_id = ANY(JWT.teacherBatchIds)`
- Admins: unrestricted

### 5.4 Login Integration

```typescript
const res = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
  credentials: 'include',
});
const { accessToken, user } = await res.json();
authStore.setToken(accessToken); // memory only, not localStorage
router.push(`/${user.role}`);
```

### 5.5 Password Reset Flow

1. `POST /api/auth/forgot-password` — rate-limited 3/hour per email
2. Email sent with link: `${APP_URL}/reset-password?token=<raw_token>`
3. `POST /api/auth/reset-password` — validates hash, bcrypt new password, revokes all refresh tokens
4. Pages `app/forgot-password/page.tsx` and `app/reset-password/page.tsx` must be created (neither exists currently)

---

## 6. Audio and Document Storage

### 6.1 Service: Supabase Storage

**Two buckets:**
- `learning-materials` — public read. Shaykh audio, Matn recitation, PDFs, weekly portion pack audio. No signing needed for playback.
- `student-submissions` — private. Student recording audio. Access requires signed URL from API.

### 6.2 LRU Audio Deletion Policy (Q2 Updated)

**Policy:** Audio files in `student-submissions` are deleted by a cleanup job when storage usage exceeds `platform_settings.storage_cleanup_threshold_percent` (default 80%). Files are deleted in order of oldest `submitted_at` first.

**What is deleted:** Only the audio file in Supabase Storage. The `audio_submissions` row is never deleted. `audio_storage_key` is set to NULL and `audio_deleted_at` is set.

**What is preserved:** Submission counts, streak data, and participation history are unaffected by audio deletion. Students retain full history of what they submitted and when.

**Cleanup job:** Vercel Cron (free, runs daily) or Supabase Edge Function. Pseudocode:

```typescript
// scripts/cleanup-audio.ts (Vercel Cron: daily at 03:00 UTC)
async function cleanupAudio() {
  const stats = await supabase.storage.getBucketStats('student-submissions');
  const usagePercent = (stats.sizeBytes / stats.maxBytes) * 100;
  const threshold = await db.query('SELECT storage_cleanup_threshold_percent FROM platform_settings');

  if (usagePercent < threshold) return; // Nothing to do

  // Delete oldest submissions until below threshold
  const toDelete = await db.query(`
    SELECT id, audio_storage_key FROM audio_submissions
    WHERE audio_storage_key IS NOT NULL
    ORDER BY submitted_at ASC
    LIMIT 100
  `);

  for (const row of toDelete) {
    await supabase.storage.from('student-submissions').remove([row.audioStorageKey]);
    await db.query(
      `UPDATE audio_submissions SET audio_storage_key = NULL, audio_deleted_at = now() WHERE id = $1`,
      [row.id]
    );
  }
}
```

### 6.3 Upload Flow

```
1. Student records/selects audio
2. Browser: POST /api/files/presigned-upload
   Body: { fileType: 'audio/webm', fileSizeBytes: 180000, bucket: 'student-submissions' }
3. API: validate type/size → generate presigned PUT URL (15-min validity)
   Response: { uploadUrl, storageKey: 'submissions/{batch_id}/{student_id}/{uuid}.webm' }
4. Browser: PUT uploadUrl directly to Supabase (bypasses Vercel)
5. Browser: POST /api/student/submissions
   Body: { assignmentId, durationSeconds, recordingSource, storageKey }
6. API: creates audio_submission row, status = 'submitted'
```

### 6.4 Access Control

| File type | Student | Teacher | Admin |
|---|---|---|---|
| Learning material audio | Own batch | Assigned batches | All |
| Weekly portion pack audio | Own batch | Assigned batches | All |
| Student submission audio | Own only | No access | All |

Teachers do not access student submission audio. No audio playback of student recordings in the teacher UI.

### 6.5 File Validation

Allowed MIME types (student uploads): `audio/webm`, `audio/mp4`, `audio/mpeg`, `audio/x-m4a`, `audio/wav`, `audio/ogg`  
Maximum file size: 50 MB (covers ~50 minutes at 128 kbps)

Presigned URL is scoped to specific content-type and content-length-range — Supabase rejects mismatched uploads.

---

## 7. Mock Data Migration Strategy

### 7.1 Seed vs. Demo vs. Drop

| Constant | Decision | Notes |
|---|---|---|
| `MOCK_PROGRAM` | **Seed** | Real program record |
| `MOCK_MUTOON` | **Seed** | 4 canonical texts |
| `MOCK_BATCHES` | **Seed** | Migrate `weeklyThathbeetEnabled` as `weekly_thathbeet_override = 'enabled'` for Batch 03 (has completed mutoon), `'inherit'` for Batch 04/08 |
| `MOCK_TEACHERS` | **Seed** | Create user accounts, send password-setup emails |
| `MOCK_STUDENTS` | **Demo only** | Test fixtures only, do not seed to production |
| `MOCK_COURSES` | **Seed** | Real course structure |
| `MOCK_LESSONS` | **Seed** | Real lessons; `storage_key` null until files uploaded |
| `MOCK_WEEKLY_PORTIONS` | **Seed** | Real portion packs; audio keys null until files uploaded |
| `MOCK_ASSIGNMENTS` | **Demo only** | Dec 2026 dated data — test fixtures |
| `MOCK_SUBMISSIONS` | **Drop** | Demo submissions; simplified status model |
| `MOCK_SCHEDULES` | **Demo only** | Dec 2026 — test fixtures |
| `MOCK_RECITAL_GROUPS` | **Seed** | Real groups with real Zoom links — preserve verbatim (Q8) |
| `MOCK_RECITAL_SESSIONS` | **Demo only** | Test fixtures |
| `MOCK_EXAMINATIONS` | **Partial seed** | Written exam Google Form URLs: placeholder — do NOT seed. Oral exam Zoom links: seed as NULL, flag for admin to supply real URLs via dashboard (Q8). |
| `MOCK_ANNOUNCEMENTS` | **Seed** | ann-01 attachment URL is placeholder — set `attachment_url = NULL` |
| `MOCK_NOTIFICATIONS` | **Drop** | Demo only |
| `MOCK_APPLICATIONS` | **Demo only** | Test fixtures |
| `MOCK_SCORING_CONFIGS` | **Seed** | Add `recital_calculation_method = 'sum'` as default for all existing batches |
| `MOCK_STUDENT_RESULTS` | **Drop** | Demo results for demo students |
| `MOCK_WEEKLY_RESULTS` | **Drop** | Demo only |
| `MOCK_PLATFORM_SETTINGS` | **Seed** | Add `weekly_thathbeet_default_enabled = TRUE`, `storage_cleanup_threshold_percent = 80` |

### 7.2 Transition Plan

```typescript
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';
```

Demo frontend continues with `NEXT_PUBLIC_USE_MOCK_DATA=true`. Features switch one at a time per phase.

### 7.3 Components Needing Most Integration Work

1. `SabeelProvider.tsx` — refactor to React Query hooks
2. `AudioRecorder.tsx` — presigned upload flow
3. `AudioPlayer.tsx` — signed URL fetch (private materials)
4. Teacher submission pages — repurpose as count/status dashboards
5. `app/login/page.tsx` — replace role-string pattern

---

## 8. Testing Strategy

### 8.1 Unit Tests (Vitest)

- `computeRecitalMarks()` — test all three methods, absent/excused = 0 (Q7), individual marks (Q1)
- `isWeeklyThathbeetActive()` — test all three override values × both platform defaults (Q4)
- `computeResultTotals()` — all `use*` flag combinations
- Weekly portion auto-generates `new_memorization` assignment with `source = 'weekly_portion'` (Q3)
- Examination URL requirement before status = 'open' (Q8)
- JWT generation/validation, bcrypt helpers, presigned URL generation

### 8.2 Integration Tests (Vitest + Supertest)

| Endpoint | Why critical |
|---|---|
| `POST /api/auth/login` | Gateway |
| `POST /api/student/submissions` | Status = 'submitted' only — no review state |
| `PUT /api/teacher/recital-sessions/:id/attendance` | Individual marks → results |
| `GET /api/student/results` | Privacy isolation |
| `GET /api/student/assignments` | Weekly thathbeet gating per effective value |
| `POST /api/teacher/weekly-portions` | Auto-creates assignment with source = 'weekly_portion' |
| `PATCH /api/teacher/batches/:id/weekly-thathbeet` | Teacher override changes effective value |
| `PUT /api/admin/batches/:id/scoring` | Recital method persisted correctly |
| `PATCH /api/admin/examinations/:id/status` | Blocked without URL |
| `POST /api/files/presigned-upload` | Storage security |

### 8.3 End-to-End Tests (Playwright)

1. **Student submission loop:** Login → record audio → submit → status = 'submitted' (not pending/accepted)
2. **Teacher recital marks:** Login as teacher → record individual marks per student → verify marks appear in student's weekly result using the batch's configured calculation method
3. **Weekly thathbeet — platform default:** Admin sets platform default to TRUE → new batch with `inherit` shows weekly thathbeet assignment
4. **Weekly thathbeet — teacher override:** Teacher sets batch to `disabled` → students in that batch no longer see weekly thathbeet
5. **Recital calculation methods:** Configure batch to 'sum' → check result. Change to 'average' → verify recalculation. Change to 'convert_to_fixed' with target 20 → verify conversion.
6. **Exam Zoom link:** Admin tries to open oral exam without URL → blocked. Admin enters real URL → exam opens. Student sees "Join Zoom Meeting" link.
7. **Result privacy:** Student A's results page never shows Student B's data.

---

## 9. Deployment Architecture

| Component | Service | Cost |
|---|---|---|
| Frontend + API routes | Vercel | Free |
| Database | Supabase PostgreSQL | Free (500 MB) |
| File storage | Supabase Storage | Free (1 GB) |
| Scheduled cleanup job | Vercel Cron | Free (1 cron/project) |
| ORM | Drizzle ORM | Free |
| CI/CD | GitHub Actions | Free |

### 9.1 Environment Variables

```
# Auth
JWT_PRIVATE_KEY=<RS256 private key PEM>
JWT_PUBLIC_KEY=<RS256 public key PEM>
SESSION_SECRET=<32 bytes hex>

# Supabase
DATABASE_URL=postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres
DIRECT_DATABASE_URL=postgresql://...
NEXT_PUBLIC_SUPABASE_URL=https://[ref].supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service role key>   # server-side only
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>

# Email
EMAIL_SMTP_HOST=smtp.gmail.com
EMAIL_SMTP_USER=...
EMAIL_SMTP_PASSWORD=...
EMAIL_FROM=noreply@sabeelunnajaah.org

# App
APP_URL=https://app.sabeelunnajaah.org
NEXT_PUBLIC_USE_MOCK_DATA=false
```

### 9.2 CI/CD

```yaml
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run db:migrate
      - run: npm run test:unit
      - run: npm run test:api
  deploy:
    if: github.ref == 'refs/heads/main'
    needs: [test]
    steps:
      - run: npm run db:migrate:prod
      - uses: vercel/action@v1
```

---

## 10. Phased Implementation Roadmap

### Phase 0 — Infrastructure Setup (~3 days)
- Supabase project (database + storage buckets)
- Drizzle schema files for all 20+ tables
- Database migrations
- GitHub Actions CI
- Files: `lib/db.ts`, `lib/storage.ts`, `lib/auth.ts`, `db/schema/`, `db/migrations/0001_initial.sql`, `.github/workflows/ci.yml`

---

### Phase 1 — Authentication and User Management (~5 days)
- Real login, refresh, logout, password reset
- Files: `app/api/auth/*/route.ts`, `app/forgot-password/page.tsx` (new), `app/reset-password/page.tsx` (new), `app/login/page.tsx` (replace role-string), `lib/api-client.ts`, `scripts/seed-teachers.ts`, `scripts/seed-admin.ts`

---

### Phase 2 — Student Submission Workflow (~6 days)
- Audio upload → Supabase, submission counts, history
- Files: `app/api/files/*/route.ts`, `app/api/student/assignments/route.ts`, `app/api/student/submissions/route.ts`, `app/api/student/batch/route.ts`, `app/api/student/schedule/route.ts`, `app/api/student/weekly-portions/route.ts`, `components/shared/AudioRecorder.tsx`, `components/shared/AudioPlayer.tsx`

---

### Phase 3 — Weekly Lessons, Recitals, and Attendance (~6 days)
- Teacher manages weekly portions (auto-generates assignments), schedules recitals, records individual marks per student
- Files: `app/api/teacher/assignments/route.ts`, `app/api/teacher/schedules/route.ts`, `app/api/teacher/weekly-portions/route.ts`, `app/api/teacher/recital-groups/route.ts`, `app/api/teacher/recital-sessions/route.ts`, `app/api/teacher/recital-sessions/[id]/attendance/route.ts`, `app/api/teacher/progress/route.ts`, `app/api/student/recitals/route.ts`, teacher submission count dashboard pages, `lib/weekly-thathbeet.ts`

---

### Phase 4 — Results and Scoring (~7 days)
- Results computed from submission counts + `computeRecitalMarks()` using batch's configured method
- Files: all result API routes, `lib/scoring.ts` (computeRecitalMarks, computeResultTotals), `app/api/admin/batches/[id]/scoring/route.ts`

---

### Phase 5 — Examinations and Zoom/Forms URLs (~5 days)
- Admin enters real Zoom/Google Forms URLs via dashboard
- Status transition blocked without URL
- Files: all examination API routes, `app/api/admin/examinations/[id]/route.ts`

---

### Phase 6 — Admin Management and Registration (~8 days)
- Full admin CRUD: batches, students, teachers, mutoon, courses, registrations
- Weekly thathbeet platform default + batch override controls
- Files: all `/app/api/admin/*` routes, `app/api/registrations/route.ts`, `scripts/seed-production.ts`

---

### Phase 7 — Notifications and Announcements (~4 days)
- Server-generated notifications
- Notification triggers (Q2.1 updated):
  - Student submits audio → no teacher notification
  - Teacher records recital attendance → notification to students (attended/absent)
  - Teacher publishes weekly results → notification to students
  - Admin publishes final results → notification to students
  - New announcement → notification to target audience
- Files: `app/api/admin/announcements/route.ts`, `app/api/student/announcements/route.ts`, `lib/notifications.ts`

---

### Phase 8 — Reports and Analytics (~4 days)
- Submission rates, recital attendance rates, recital marks distribution, exam pass/fail rates
- Files: `app/api/admin/reports/route.ts`

---

### Phase 9 — Production Hardening (~5 days)
- LRU audio cleanup Vercel Cron job
- Rate limiting, Sentry error tracking, audit trails
- Storage usage monitoring and alerts
- Files: `app/api/cron/cleanup-audio/route.ts`, `lib/rate-limit.ts`, `lib/audit.ts`

---

## 11. Identified Gaps (Resolved and Remaining)

### Resolved by v2.1

| Gap | Resolution |
|---|---|
| Q1 — Recital marks individual vs. session | Confirmed individual per student. `recital_attendance.marks_awarded` per row. |
| Q2 — Audio retention | LRU deletion policy with configurable threshold. Submission records never deleted. |
| Q3 — New memorization source | `source` field: `'weekly_portion'` auto-generated, `'teacher_created'` manual. |
| Q4 — Weekly thathbeet trigger | Platform default + batch override system. `weekly_thathbeet_override IN ('inherit','enabled','disabled')`. |
| Q5 — Recital calculation | Three methods: sum, average, convert_to_fixed. Admin-selectable per batch in scoring config. |
| Q6 — Teacher dashboard | Six data points fully specified in `GET /api/teacher/progress` response shape. |
| Q7 — Missed recital | Absent and excused both = 0 marks. Only attended contributes. |
| Q8 — Zoom links | Three recital group links: developer-seeded, admin-editable. Oral exam links: admin-entered before release. |

### Remaining Gaps

**Gap 1 — No User Account Creation for Accepted Applicants**  
No mechanism to convert an accepted application into a student account. Must be built: admin accepts → system creates user → sends credentials email.

**Gap 2 & 3 — Placeholder Exam URLs**  
Two oral exam Zoom links and two Google Form URLs are placeholder values. Must not be seeded. Admin must supply real URLs via dashboard.

**Gap 4 — Announcement Attachment URL Is Placeholder**  
ann-01 attachment URL is a demo value. Migrate body, set `attachment_url = NULL`.

**Gap 5 — No SMTP Configuration**  
`.env.example` has no mail config. Required for password reset and student credential emails.

**Gap 6 — No Resubmission Limit**  
`attempt_number` increments but no maximum is defined. Needs a policy decision. Recommend adding `max_submission_attempts INTEGER DEFAULT NULL` to `platform_settings` (NULL = unlimited).

**Gap 7 — Recital Group Membership**  
`RecitalGroup.studentIds[]` and `StudentProfile.recitalGroupId` can go out of sync. Normalized to `student_profiles.recital_group_id` in the DB. API responses compute `studentIds` via JOIN.

**Gap 8 — `batch.studentCount` Is Stale**  
Return `COUNT(*)` from `student_profiles WHERE batch_id = $1` in real API responses.

**Gap 9 — `forgot-password` Page Missing**  
Route linked from login page but no file exists. Created in Phase 1.

**Gap 10 — `lessonId` Nullable on Assignments**  
Allowed for ad-hoc assignments (`source = 'teacher_created'`). Schema reflects this.

---

*End of Architecture Plan — Version 2.1*

**Summary for implementers:** All eight program requirements are now fully confirmed and integrated. Audio submissions are count-only with two states. Weekly thathbeet uses a platform default + per-batch teacher override system. Recital marks are individual per student with three admin-selectable calculation methods. Audio files use LRU deletion (not hard time-based deletion) to manage storage. The teacher progress dashboard returns all six required data points. Absent students receive zero recital marks. Three recital Zoom links are developer-seeded and admin-editable. Oral exam Zoom links are entered by admins before exams go live. The 9-phase roadmap is unchanged.
