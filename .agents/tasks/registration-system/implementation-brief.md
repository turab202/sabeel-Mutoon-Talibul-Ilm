# SABEEL Registration System — Full Implementation

Read the investigation report at .agents/tasks/registration-system/investigation.md before starting.

Key facts:
- DB has 1 batch (SN-B08, id=d0015e98, active), 0 students, 0 applications, 0 mutoon_books
- Program ID: 85ca3cc4-2ed9-4510-afd9-df4f4471a850
- NEXT_PUBLIC_USE_MOCK_DATA=false in .env.local
- No registration_forms table exists
- Uncommitted batch modal in app/admin/batches/page.tsx — commit it first
- POST /api/registrations works, app/register/page.tsx has the full form design to reuse
- Approval does NOT create accounts — needs to be implemented
- lib/email.ts has sendWelcomeEmail

## PHASE 1: Schema + Seed

### 1a. Commit uncommitted work
git add app/admin/batches/page.tsx components/ui/Modal.tsx && git commit -m "feat: batch create/edit modal"

### 1b. Schema additions in db/schema/registration.ts
Add tables: registration_forms, registration_form_batches.
registration_forms cols: id uuid pk, slug text unique, title text not null, description text, form_type text ('existing_student_onboarding'|'new_admission'), status text default 'draft' ('draft'|'published'|'closed'), opens_at timestamptz, closes_at timestamptz, instructions text, created_by uuid->users, timestamps.
registration_form_batches: form_id->registration_forms cascade, batch_id->batches cascade, pk(form_id,batch_id).

Add to db/schema/ (new file db/schema/activation.ts or in users.ts):
account_activation_tokens: id uuid pk, user_id uuid->users cascade, token_hash text unique, expires_at timestamptz not null, consumed_at timestamptz, created_at timestamptz default now().

Alter registration_applications: add form_id uuid->registration_forms null, user_id uuid->users null, application_type text null.
Alter student_profiles: add phone text null, gender text null, country text null, nationality text null.
Alter batches: add registration_open boolean not null default false. Update status CHECK to include 'archived'.

Export new tables from db/schema/index.ts.

### 1c. Generate and apply migration
Run: npx drizzle-kit generate
Then apply via Node script (PowerShell spinner hides errors):
// scripts/apply-migration.mjs
import postgres from 'postgres';
import { config } from 'dotenv';
import { readFileSync, readdirSync } from 'fs';
config({ path: '.env.local' });
const client = postgres(process.env.DIRECT_DATABASE_URL, { ssl: 'require', max: 1 });
const applied = await client`SELECT hash FROM __drizzle_migrations`;
const appliedSet = new Set(applied.map(r => r.hash));
const files = readdirSync('db/migrations').filter(f => f.endsWith('.sql') && !f.includes('no-op')).sort();
for (const file of files) {
  const tag = file.replace('.sql', '');
  if (appliedSet.has(tag)) { console.log('Skip:', tag); continue; }
  console.log('Applying:', tag);
  const sql = readFileSync('db/migrations/' + file, 'utf8');
  await client.unsafe(sql);
  await client`INSERT INTO __drizzle_migrations (hash, created_at) VALUES (${tag}, ${Date.now()}) ON CONFLICT DO NOTHING`;
  console.log('Done:', tag);
}
await client.end();
Run: node scripts/apply-migration.mjs
Delete the script after success.

### 1d. Seed Batches 1-8
Create scripts/seed-batches.mjs, run it, delete it.
Insert B01 (completed), B02-B07 (active, start dates 2024-04-01 through 2025-07-01).
UPDATE B08 (d0015e98) to set registration_open=false only, preserve all other data.
Add scoring configs for new batches (ON CONFLICT DO NOTHING).
Curriculum texts for all new batches: ['1. Nawaaqid Al-Islam (Nullifiers of Islam)', "2. Al-Qawaa'id Al-Arba' (Four Fundamental Principles)", '3. Al-Usool Ath-Thalaathah (Three Fundamental Principles)', "4. Al-Arba'een An-Nawawiyyah (40 Ahadith of Imam An-Nawawi)"]

## PHASE 2: Backend APIs

### Registration Forms API
app/api/admin/registration-forms/route.ts — GET (list with batch names + submission count), POST (create with slug generation + batch list in transaction)
app/api/admin/registration-forms/[id]/route.ts — GET detail, PUT update
app/api/admin/registration-forms/[id]/publish/route.ts — POST: validate + set published
app/api/admin/registration-forms/[id]/close/route.ts — POST: set closed
app/api/admin/registration-forms/[id]/duplicate/route.ts — POST: copy with new slug, draft status
app/api/public/registration-forms/[slug]/route.ts — GET no-auth: return published form with eligible batch details (title, description, instructions, formType, batches array including recitalSlotOptions/curriculumTexts/bannerImageUrl). Return 404 if not found/draft, 410 if closed/expired.

Auth for admin routes: admin role + manage_batches permission.

### Update existing routes
app/api/registrations/route.ts POST — accept optional formSlug. If provided: validate form published+open, for existing_student_onboarding only require fullName/email/phone/preferredBatchId (must be in eligible batches), set form_id and application_type. Existing behavior unchanged when no formSlug.
app/api/public/batches/route.ts — when status=enrolling, also include batches where registration_open=true: WHERE status='enrolling' OR registration_open=true
app/api/admin/batches/[id]/route.ts PATCH — add registration_open, registration_opens_at, registration_closes_at to updatable fields.

### Approval API
app/api/admin/registrations/[id]/route.ts (new file) — GET detail, PATCH approve/reject.

PATCH {action:'approve'} — DB transaction:
1. Guard: if application.user_id set → 409
2. Check for existing user by email
3. If not exists: insert user (role='student', is_active=false, temp password via hashPassword+generateTempPassword from lib/auth.ts)
4. If exists: check not already in student_profiles for same batch
5. Insert student_profiles (id=userId, batch_id=preferred_batch_id, time_zone, enrolled_at=now(), status='active', phone/gender/country/nationality from application)
6. Update application: status='accepted', user_id, reviewed_by, reviewed_at
7. Generate activation token: crypto.randomBytes(32).toString('hex'), sha256 hash, insert account_activation_tokens (expires 7 days)
8. Try sendWelcomeEmail (import from lib/email.ts) with link {APP_URL}/activate?token={rawToken}
9. Return { userId, isNewAccount, activationLink, emailSent }

PATCH {action:'reject', reason?} — update status='declined', reviewer_notes, reviewed_by, reviewed_at.

### Account activation
app/api/auth/activate/route.ts (POST) — {token, password}: hash token, find valid non-consumed non-expired row, set user is_active=true + new password_hash, mark token consumed. Return {success, email}.

## PHASE 3: Frontend

### Activation page
app/activate/page.tsx ('use client', read ?token from useSearchParams)
"Set Your Password" form — password + confirm. POST to /api/auth/activate.
Success: "Account activated — log in now" + link to /login.
Error: "Link expired or already used."
Match design: bg-[#F7F5ED], PublicHeader, PublicFooter, same card/button components as /register.

### Admin Registration Forms page
app/admin/registration-forms/page.tsx

Create hook: hooks/admin/useAdminRegistrationForms.ts (useQuery on /api/admin/registration-forms, useMutation for create/update/publish/close/duplicate)

Page content:
- Header: "Registration Forms" title + "Create Form" button
- Form cards: title, type badge (green=onboarding, blue=admission), status badge, eligible batches (chips), opens/closes dates, submission count, action buttons (Edit, Preview, Publish/Close, Duplicate, Copy Link)
- Create/Edit modal fields: title (text), formType (select: Existing Student Onboarding / New Student Admissions), description (textarea), instructions (textarea — for applicants), eligible batches (checkboxes — list all non-completed batches), opensAt/closesAt (datetime-local inputs, optional)
- Copy Link: navigator.clipboard.writeText(window.location.origin + '/register/' + slug) + inline success toast
- Preview: window.open('/register/' + slug, '_blank')
- Publish/Close with window.confirm()

Add to config/navigation.ts admin section under "Admissions & People" (before Applications & Waitlist):
{ label: 'Registration Forms', href: '/admin/registration-forms', icon: ClipboardList (from lucide-react) }

Update app/admin/registrations/page.tsx real mode: replace "Open New Batch Registration" link with: router.push('/admin/registration-forms') or <Link href="/admin/registration-forms">.

### Update admin approval UI in app/admin/registrations/page.tsx
When an application is approved (status set to 'accepted'), call the new PATCH /api/admin/registrations/[id] with {action:'approve'} instead of showing the manual "Create Student Account" sub-form.
Show the returned activationLink with copy button and instruction "Share this activation link with the student via WhatsApp".
Show emailSent status.

### Public form-aware registration
app/register/[slug]/page.tsx ('use client')

useSWR or useEffect to fetch /api/public/registration-forms/[slug].
Loading: spinner.
Not found/closed: show the closed-window UI from app/register/page.tsx (the exact "Admissions Window Currently Closed" section — copy it).

If published + open:
  For 'existing_student_onboarding': Simplified form:
    - Hero: banner (first eligible batch bannerImageUrl ?? '/assets/admissions/image_924a072e.png'), form title + instructions
    - Fields: Full Name, Email, WhatsApp Number, "Your Current Batch" (select from eligible batches), Time Zone
    - Submit: POST /api/registrations with formSlug + all fields + sensible defaults for required DB fields not shown (agreedExpectations:true, agreedPrivacyCovenant:true, arabicReadingLevel:'intermediate', weeklyCommitmentHours:'5–7 hours / week', country:'Not provided', nationality:'Not provided', age:'18', gender:'female', motivation:'Existing student onboarding')
    - Confirmation: "Application Submitted" with reference code + batch name + "The administrator will review and set up your account"
  For 'new_admission': Full form (copy field set from app/register/page.tsx, source batches from form.eligibleBatches array)

Design: match app/register/page.tsx exactly — same colors, components, layout.

## PHASE 4: Extend Batch Modal

In app/admin/batches/page.tsx extend the existing Create/Edit modal:
- Add Registration Open toggle (boolean field, independent of status)
- Add Registration Opens/Closes date inputs (shown when registration_open=true)
- Add curriculum texts editor: list of text inputs with Add/Remove buttons, default value from batch
- Status dropdown must include 'archived' option

Update the handleSave function to include registration_open, registration_opens_at, registration_closes_at in the PATCH/PUT body.

## PHASE 5: Type check + build + commit

1. npx tsc --noEmit — fix all errors
2. Try npx next build — check exit code, fix errors if any
3. git add -A && git commit -m "feat: complete registration system — forms, approval, activation, batch seeding B1-B8"

---

Constraints:
- Never truncate/reset production DB tables
- Never overwrite SN-B08 existing curriculum_texts, supervisors, audience_restriction, banner_image_url
- Keep all existing functionality
- Match SABEEL design (bg-[#F7F5ED], #173D35 headings, existing UI components)
- Server-side auth on all admin routes
- DB transaction on approval
- Fix all TypeScript errors
