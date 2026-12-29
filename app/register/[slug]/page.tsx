'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertCircle,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { apiFetch, ApiClientError } from '@/lib/api-client';

// ── Types ─────────────────────────────────────────────────────────────────────

interface FormBatch {
  id: string;
  code: string;
  name: string;
  status: string;
  level?: string;
  timeZone?: string;
  startDate?: string;
  registrationDeadline?: string | null;
  audienceRestriction?: string | null;
  supervisors?: string | null;
  curriculumTexts?: string[] | null;
  recitalSlotOptions?: { value: string; label: string; schedule: string }[] | null;
  bannerImageUrl?: string | null;
  summary?: string | null;
}

interface PublicForm {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  instructions: string | null;
  formType: 'existing_student_onboarding' | 'new_admission';
  status: 'published' | 'closed' | 'draft';
  opensAt: string | null;
  closesAt: string | null;
  batches: FormBatch[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const DEFAULT_LEVEL_1_TEXTS = [
  '1. Nawaaqidhul Islam (Nullifiers of Islam)',
  "2. Qawaid Al-Arba' (Four Fundamental Principles regarding Shirk)",
  '3. Usool Ath-Thalatha (Three Fundamental Principles)',
  '4. 40 Ahadith of Imam An-Nawawi',
];

const DEFAULT_RECITAL_GROUP_OPTIONS = [
  { value: 'group_1', label: 'Group 1', schedule: '8:30 PM Pakistan Time (PKT) every Saturday' },
  { value: 'group_2', label: 'Group 2', schedule: '8:00 AM Pakistan Time (PKT) every Saturday' },
  { value: 'group_3', label: 'Group 3', schedule: '2:00 PM Pakistan Time (PKT) every Sunday' },
];

const TIME_ZONES = [
  'Asia/Karachi (PKT UTC+5)',
  'Asia/Riyadh (UTC+3)',
  'Europe/London (UTC+0)',
  'America/New_York (UTC-5)',
  'America/Toronto (UTC-5)',
  'Asia/Kuala_Lumpur (UTC+8)',
];

// ── Closed window UI (copied from /register) ──────────────────────────────────

function ClosedWindow() {
  return (
    <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
      <div className="space-y-2 border-b border-[#E7E9E3] pb-5">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4690E]">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Admissions Window Currently Closed</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
          Student Registration Is Temporarily Closed
        </h1>
        <p className="text-sm text-[#525D56] max-w-3xl leading-relaxed">
          Enrollment for the most recent intake has concluded and active cohorts have begun their
          weekly memorization, Thathbeet, and live recital schedules. When administration opens
          registration for the next cohort, this page will automatically reopen for applications.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/status"
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
        >
          Check Existing Application Status
        </Link>
        <Link
          href="/courses"
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2]"
        >
          Explore Mutoon &amp; Courses
        </Link>
      </div>
    </section>
  );
}

// ── Onboarding form (existing_student_onboarding) ─────────────────────────────

function OnboardingForm({ form }: { form: PublicForm }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredBatchId, setPreferredBatchId] = useState(form.batches[0]?.id ?? '');
  const [timeZone, setTimeZone] = useState('Asia/Karachi (PKT UTC+5)');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRefCode, setSubmittedRefCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedBatch = form.batches.find((b) => b.id === preferredBatchId) ?? form.batches[0];

  const bannerSrc =
    form.batches.find((b) => b.bannerImageUrl)?.bannerImageUrl ??
    '/assets/admissions/image_924a072e.png';

  const validate = () => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = 'Please enter a valid email address.';
    if (phone.trim().length < 6)
      next.phone = 'Please enter your WhatsApp number including country code.';
    if (!preferredBatchId) next.batch = 'Please select your current batch.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const data = await apiFetch<{ referenceCode: string }>('/api/registrations', {
        method: 'POST',
        skipAuth: true,
        body: {
          formSlug: form.slug,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          preferredBatchId,
          timeZone,
          // Sensible defaults for required DB fields not shown on this simplified form
          age: '18',
          gender: 'female',
          country: 'Not provided',
          nationality: 'Not provided',
          arabicReadingLevel: 'intermediate',
          weeklyCommitmentHours: '5–7 hours / week',
          motivation: 'Existing student onboarding',
          priorMutoonExperience: 'None listed',
          recitalGroupPreference: 'group_1',
          agreedExpectations: true,
          agreedPrivacyCovenant: true,
        },
      });
      setSubmittedRefCode(data.referenceCode);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRefCode) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#1E6B4B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#202923]">
              Application Submitted, Alhamdulillah
            </h2>
            <p className="text-sm text-[#525D56]">
              Your onboarding information has been recorded. The administrator will review your
              details and set up your SABEEL account.
            </p>
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#737B75]">Application Reference Code</p>
            <p className="font-mono-tabular text-lg font-semibold text-[#173D35] mt-0.5">
              {submittedRefCode}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Batch Selected</p>
            <p className="font-medium text-[#202923] mt-0.5">
              {selectedBatch?.code} — {selectedBatch?.name}
            </p>
          </div>
        </div>

        <p className="text-sm text-[#525D56] bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg px-4 py-3">
          The administrator will review your information and set up your SABEEL portal account.
          You will receive your login details via WhatsApp.
        </p>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/status?ref=${encodeURIComponent(submittedRefCode)}`}
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A]"
          >
            Track Application Status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-[#FAF8F2] border-b lg:border-b-0 lg:border-r border-[#E7E9E3] p-5 flex items-center justify-center">
            <div className="relative w-full max-w-[280px] aspect-[3/4] rounded-lg overflow-hidden border border-[#E7E9E3] bg-[#FFFFFF]">
              <Image
                src={bannerSrc}
                alt="Sabeelun Najaah registration banner"
                fill
                priority
                className="object-contain"
              />
            </div>
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
            <div className="space-y-2 border-b border-[#E7E9E3] pb-4">
              <p className="text-xs font-medium text-[#1E6B4B]">
                Existing Student Onboarding · Sabeelun Najaah
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
                {form.title}
              </h1>
              {form.description && (
                <p className="text-sm text-[#525D56] leading-relaxed">{form.description}</p>
              )}
            </div>
            {form.instructions && (
              <p className="text-sm text-[#525D56] leading-relaxed">{form.instructions}</p>
            )}
          </div>
        </div>
      </section>

      {/* Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-xl font-semibold text-[#173D35]">
            Your Information
          </h2>
          <p className="text-xs text-[#737B75] mt-1">Fields marked with * are required.</p>
        </div>

        {submitError && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FieldWrapper label="Full Name" htmlFor="ob-name" required error={errors.fullName}>
            <Input
              id="ob-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
            />
          </FieldWrapper>

          <FieldWrapper
            label="Email Address"
            htmlFor="ob-email"
            required
            error={errors.email}
          >
            <Input
              id="ob-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </FieldWrapper>

          <FieldWrapper
            label="WhatsApp Number (including country code)"
            htmlFor="ob-phone"
            required
            error={errors.phone}
          >
            <Input
              id="ob-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 1234567"
            />
          </FieldWrapper>

          <FieldWrapper
            label="Your Current Batch"
            htmlFor="ob-batch"
            required
            error={errors.batch}
          >
            <Select
              id="ob-batch"
              value={preferredBatchId}
              onChange={(e) => setPreferredBatchId(e.target.value)}
            >
              {form.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Time Zone" htmlFor="ob-tz">
            <Select
              id="ob-tz"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            >
              {TIME_ZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </FieldWrapper>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting…' : 'Submit Onboarding Form'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ── Full new-admission form (sourced from /register logic) ────────────────────

function NewAdmissionForm({ form }: { form: PublicForm }) {
  const batches = form.batches;

  const [preferredBatchId, setPreferredBatchId] = useState(batches[0]?.id ?? '');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>('female');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [nationality, setNationality] = useState('');
  const [timeZone, setTimeZone] = useState('Asia/Karachi (PKT UTC+5)');
  const [recitalGroupPreference, setRecitalGroupPreference] = useState(
    DEFAULT_RECITAL_GROUP_OPTIONS[0].value,
  );
  const [arabicReadingLevel, setArabicReadingLevel] = useState('fluent_with_harakaat');
  const [weeklyCommitmentHours, setWeeklyCommitmentHours] = useState('5–7 hours / week');
  const [priorMutoonExperience, setPriorMutoonExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [agreedExpectations, setAgreedExpectations] = useState(false);
  const [agreedPrivacyCovenant, setAgreedPrivacyCovenant] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedRefCode, setSubmittedRefCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeBatch = useMemo(
    () => batches.find((b) => b.id === preferredBatchId) ?? batches[0],
    [batches, preferredBatchId],
  );

  const activeAudience = activeBatch?.audienceRestriction ?? 'sisters_only';
  const recitalOptions =
    (activeBatch?.recitalSlotOptions as typeof DEFAULT_RECITAL_GROUP_OPTIONS | null) ??
    DEFAULT_RECITAL_GROUP_OPTIONS;
  const textsCovered = activeBatch?.curriculumTexts ?? DEFAULT_LEVEL_1_TEXTS;

  const isGenderMismatch =
    (activeAudience === 'sisters_only' && gender !== 'female') ||
    (activeAudience === 'brothers_only' && gender !== 'male');

  const validate = () => {
    const next: Record<string, string> = {};
    if (!activeBatch) next.batch = 'No cohort is currently open for registration.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      next.email = 'Please enter a valid email address.';
    if (fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!age.trim() || isNaN(Number(age)) || Number(age) < 10)
      next.age = 'Please enter a valid age.';
    if (activeAudience === 'sisters_only' && gender !== 'female')
      next.gender = `${activeBatch?.name ?? 'This cohort'} is strictly a Sisters-Only cohort.`;
    else if (activeAudience === 'brothers_only' && gender !== 'male')
      next.gender = `${activeBatch?.name ?? 'This cohort'} is strictly a Brothers-Only cohort.`;
    if (phone.trim().length < 6)
      next.phone = 'Please enter your phone number including country code.';
    if (country.trim().length < 2) next.country = 'Please enter your country of residence.';
    if (nationality.trim().length < 2) next.nationality = 'Please enter your nationality.';
    if (motivation.trim().length < 8)
      next.motivation = 'Please share briefly why you want to memorize Mutoon.';
    if (!agreedExpectations)
      next.agreedExpectations = 'Please confirm that you agree to the program expectations.';
    if (!agreedPrivacyCovenant)
      next.agreedPrivacyCovenant =
        'Please confirm your agreement to the recording privacy and amanah precautions.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !validate()) return;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const data = await apiFetch<{ referenceCode: string }>('/api/registrations', {
        method: 'POST',
        skipAuth: true,
        body: {
          formSlug: form.slug,
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          age: age.trim(),
          gender,
          nationality: nationality.trim(),
          country: country.trim(),
          timeZone,
          preferredBatchId: activeBatch.id,
          recitalGroupPreference,
          arabicReadingLevel,
          priorMutoonExperience: priorMutoonExperience.trim() || 'None listed',
          motivation: motivation.trim(),
          weeklyCommitmentHours,
          agreedExpectations,
          agreedPrivacyCovenant,
        },
      });
      setSubmittedRefCode(data.referenceCode);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRefCode) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#1E6B4B] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-[#202923]">
              Application Submitted, Alhamdulillah
            </h2>
            <p className="text-sm text-[#525D56]">
              Your {activeBatch?.code} registration has been recorded for{' '}
              <span className="font-medium text-[#202923]">{fullName}</span>.
            </p>
          </div>
        </div>

        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#737B75]">Application Reference Code</p>
            <p className="font-mono-tabular text-lg font-semibold text-[#173D35] mt-0.5">
              {submittedRefCode}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Chosen Recital Group</p>
            <p className="font-medium text-[#202923] mt-0.5">
              {(() => {
                const meta = recitalOptions.find((g) => g.value === recitalGroupPreference);
                return meta ? `${meta.label} — ${meta.schedule}` : 'Group 1';
              })()}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Cohort Applied For</p>
            <p className="font-medium text-[#202923] mt-0.5">{activeBatch?.name}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/status?ref=${encodeURIComponent(submittedRefCode)}`}
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A]"
          >
            Track Application Status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero section */}
      {activeBatch && (
        <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden">
          <div
            className={
              activeBatch.bannerImageUrl
                ? 'grid grid-cols-1 lg:grid-cols-12'
                : 'block'
            }
          >
            {activeBatch.bannerImageUrl && (
              <div className="lg:col-span-5 bg-[#FAF8F2] border-b lg:border-b-0 lg:border-r border-[#E7E9E3] p-5 flex items-center justify-center">
                <div className="relative w-full max-w-[340px] aspect-[3/4] rounded-lg overflow-hidden border border-[#E7E9E3] bg-[#FFFFFF]">
                  <Image
                    src={activeBatch.bannerImageUrl}
                    alt={`Registration banner for ${activeBatch.name}`}
                    fill
                    priority
                    className="object-contain"
                  />
                </div>
              </div>
            )}
            <div
              className={
                activeBatch.bannerImageUrl
                  ? 'lg:col-span-7 p-6 sm:p-8 space-y-5'
                  : 'p-6 sm:p-8 space-y-5'
              }
            >
              <div className="space-y-2 border-b border-[#E7E9E3] pb-4">
                <p className="text-xs font-medium text-[#1E6B4B]">
                  Registration Open ·{' '}
                  {activeAudience === 'sisters_only'
                    ? 'Sisters Only'
                    : activeAudience === 'brothers_only'
                    ? 'Brothers Only'
                    : 'Open Cohort'}
                  {activeBatch.registrationDeadline
                    ? ` · Deadline ${activeBatch.registrationDeadline}`
                    : ''}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
                  {activeBatch.name}
                </h1>
                {activeBatch.summary && (
                  <p className="text-sm text-[#525D56] leading-relaxed">{activeBatch.summary}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1">
                  <p className="font-semibold text-[#173D35]">Program Supervision</p>
                  <p className="text-[#202923] font-medium">
                    {activeBatch.supervisors ?? 'Ustadha Umm Hudhayfah & Ustadha Umm Abdullah'}
                  </p>
                  <p className="text-[#737B75]">
                    Cohort Start: {activeBatch.startDate} · {activeBatch.code}
                  </p>
                </div>
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1">
                  <p className="font-semibold text-[#173D35]">Explanations &amp; Lessons</p>
                  <p className="text-[#202923] font-medium">
                    Recorded lectures of Shaykh Sa&apos;eed Hassan
                  </p>
                  <p className="text-[#737B75]">
                    With question opportunities &amp; written Sharh of Shaykh Salih Al-Fawzan
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <p className="font-semibold text-[#202923] inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    <span>Texts You&apos;ll Cover</span>
                  </p>
                  <ul className="space-y-1 text-[#525D56]">
                    {textsCovered.map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <p className="font-semibold text-[#202923] inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    <span>Weekly Live Recitals</span>
                  </p>
                  <ul className="space-y-1 text-[#525D56]">
                    {recitalOptions.map((grp) => (
                      <li key={grp.value}>
                        <strong className="text-[#202923]">{grp.label}:</strong> {grp.schedule}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Registration form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="border-b border-[#E7E9E3] pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#173D35]">
              {activeBatch?.code ?? ''} Registration Form
            </h2>
            <p className="text-xs text-[#737B75] mt-1">
              {activeBatch
                ? `Applying for ${activeBatch.name}. Fields marked with * are required.`
                : 'Fields marked with * are required.'}
            </p>
          </div>
          {activeBatch?.level && (
            <span className="text-xs font-mono-tabular text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-md px-2.5 py-1 self-start">
              {activeBatch.level}
            </span>
          )}
        </div>

        {submitError && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Section 1 — Personal Details */}
        <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
          <h3 className="text-sm font-semibold text-[#173D35]">1. Personal Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FieldWrapper label="Email Address" htmlFor="na-email" required error={errors.email}>
              <Input
                id="na-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </FieldWrapper>

            <FieldWrapper label="Full Name" htmlFor="na-name" required error={errors.fullName}>
              <Input
                id="na-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
              />
            </FieldWrapper>

            <FieldWrapper label="Age" htmlFor="na-age" required error={errors.age}>
              <Input
                id="na-age"
                type="number"
                min={10}
                max={99}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 23"
              />
            </FieldWrapper>

            <FieldWrapper
              label="Phone Number (including country code)"
              htmlFor="na-phone"
              required
              error={errors.phone}
            >
              <Input
                id="na-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 1234567"
              />
            </FieldWrapper>

            <FieldWrapper
              label="Country of Residence"
              htmlFor="na-country"
              required
              error={errors.country}
            >
              <Input
                id="na-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Pakistan, United Kingdom"
              />
            </FieldWrapper>

            <FieldWrapper label="Nationality" htmlFor="na-nationality" required error={errors.nationality}>
              <Input
                id="na-nationality"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                placeholder="e.g. Pakistani, British"
              />
            </FieldWrapper>

            <FieldWrapper
              label="Local Time Zone"
              htmlFor="na-tz"
              hint={activeBatch?.timeZone ? `Batch anchor time zone: ${activeBatch.timeZone}` : undefined}
            >
              <Select
                id="na-tz"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
              >
                {TIME_ZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Open Cohort(s) Accepting Registrations" htmlFor="na-batch">
              <Select
                id="na-batch"
                value={preferredBatchId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setPreferredBatchId(nextId);
                  const nextB = batches.find((b) => b.id === nextId);
                  if (nextB?.audienceRestriction === 'brothers_only') setGender('male');
                  else if (nextB?.audienceRestriction === 'sisters_only') setGender('female');
                  const nextSlots =
                    (nextB?.recitalSlotOptions as typeof DEFAULT_RECITAL_GROUP_OPTIONS | null) ??
                    DEFAULT_RECITAL_GROUP_OPTIONS;
                  setRecitalGroupPreference(nextSlots[0]?.value ?? 'group_1');
                }}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>
        </section>

        {/* Section 2 — Cohort & Recital Preference */}
        <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
          <h3 className="text-sm font-semibold text-[#173D35]">2. Cohort &amp; Recital Preference</h3>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#202923]">
              Gender <span className="text-[#B42318]">*</span>
            </p>
            <div className="flex flex-wrap items-center gap-4">
              {(['female', 'male'] as const).map((g) => (
                <label
                  key={g}
                  className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                    gender === g
                      ? 'border-[#173D35] bg-[#FAF8F2] text-[#173D35] font-medium'
                      : 'border-[#D4D8CE] bg-[#FFFFFF] text-[#202923]'
                  }`}
                >
                  <input
                    type="radio"
                    name="na-gender"
                    value={g}
                    checked={gender === g}
                    onChange={() => setGender(g)}
                    className="accent-[#173D35]"
                  />
                  <span className="capitalize">{g}</span>
                </label>
              ))}
            </div>
            {isGenderMismatch && (
              <p className="text-xs text-[#B42318] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                {errors.gender ?? 'Gender does not match this cohort restriction.'}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#202923]">
              Choose Your Group for the Weekly Live Recitals{' '}
              <span className="text-[#B42318]">*</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {recitalOptions.map((grp) => (
                <label
                  key={grp.value}
                  className={`flex flex-col gap-1 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                    recitalGroupPreference === grp.value
                      ? 'border-[#173D35] bg-[#FAF8F2]'
                      : 'border-[#D4D8CE] bg-[#FFFFFF] hover:bg-[#FAF8F2]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="na-recital"
                      value={grp.value}
                      checked={recitalGroupPreference === grp.value}
                      onChange={() => setRecitalGroupPreference(grp.value)}
                      className="accent-[#173D35]"
                    />
                    <span className="text-sm font-medium text-[#173D35]">{grp.label}</span>
                  </div>
                  <p className="text-xs text-[#737B75] pl-5">{grp.schedule}</p>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Section 3 — Background */}
        <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
          <h3 className="text-sm font-semibold text-[#173D35]">3. Arabic Reading &amp; Background</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FieldWrapper label="Arabic Reading Fluency" htmlFor="na-arabic" required>
              <Select
                id="na-arabic"
                value={arabicReadingLevel}
                onChange={(e) => setArabicReadingLevel(e.target.value)}
              >
                <option value="fluent_with_harakaat">Fluent with Harakaat</option>
                <option value="intermediate">Intermediate</option>
                <option value="beginner">Beginner</option>
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Weekly Study Availability" htmlFor="na-hours" required>
              <Select
                id="na-hours"
                value={weeklyCommitmentHours}
                onChange={(e) => setWeeklyCommitmentHours(e.target.value)}
              >
                <option value="4–5 hours / week">4–5 hours / week</option>
                <option value="5–7 hours / week">5–7 hours / week</option>
                <option value="7+ hours / week">7+ hours / week</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper
            label="Why do you want to memorize?"
            htmlFor="na-motivation"
            required
            error={errors.motivation}
          >
            <Textarea
              id="na-motivation"
              rows={3}
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="Share briefly what has motivated you to join this program..."
            />
          </FieldWrapper>

          <FieldWrapper
            label="Prior Mutoon or Islamic Study Background (Optional)"
            htmlFor="na-prior"
          >
            <Input
              id="na-prior"
              value={priorMutoonExperience}
              onChange={(e) => setPriorMutoonExperience(e.target.value)}
              placeholder="e.g. studied Al-Usool Ath-Thalaathah independently"
            />
          </FieldWrapper>
        </section>

        {/* Section 4 — Commitments */}
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-[#173D35]">4. Program Commitments</h3>

          <div
            className={`border rounded-lg p-4 space-y-3 ${
              errors.agreedExpectations
                ? 'border-[#F0C7C3] bg-[#FDF3F2]'
                : 'border-[#E7E9E3] bg-[#FAF8F2]'
            }`}
          >
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#173D35]">Program Expectations</p>
            </div>
            <ul className="text-xs text-[#525D56] space-y-1 list-disc list-inside pl-1">
              <li>Attend the weekly live recital sessions regularly</li>
              <li>Complete daily Thathbeet (review) assignments</li>
              <li>Submit weekly Thathbeet recordings on time</li>
              <li>Participate in module examinations</li>
              <li>Maintain respectful conduct in all program spaces</li>
              <li>Notify the teacher in advance of any planned absence</li>
            </ul>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedExpectations}
                onChange={(e) => setAgreedExpectations(e.target.checked)}
                className="mt-0.5 accent-[#173D35]"
              />
              <span className="text-xs text-[#202923]">
                I have read and agree to these program expectations.{' '}
                <span className="text-[#B42318]">*</span>
              </span>
            </label>
            {errors.agreedExpectations && (
              <p className="text-xs text-[#B42318]">{errors.agreedExpectations}</p>
            )}
          </div>

          <div
            className={`border rounded-lg p-4 space-y-3 ${
              errors.agreedPrivacyCovenant
                ? 'border-[#F0C7C3] bg-[#FDF3F2]'
                : 'border-[#E7E9E3] bg-[#FAF8F2]'
            }`}
          >
            <div className="flex items-start gap-3">
              <Bell className="w-4 h-4 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs font-semibold text-[#173D35]">
                Recording Privacy &amp; Amanah Precautions
              </p>
            </div>
            <p className="text-xs text-[#525D56]">
              All recitation recordings are shared only within this program for educational
              review. They are not to be distributed, published, or shared outside the program
              without explicit written permission.
            </p>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedPrivacyCovenant}
                onChange={(e) => setAgreedPrivacyCovenant(e.target.checked)}
                className="mt-0.5 accent-[#173D35]"
              />
              <span className="text-xs text-[#202923]">
                I agree to these recording privacy and amanah precautions.{' '}
                <span className="text-[#B42318]">*</span>
              </span>
            </label>
            {errors.agreedPrivacyCovenant && (
              <p className="text-xs text-[#B42318]">{errors.agreedPrivacyCovenant}</p>
            )}
          </div>
        </section>

        <div className="flex justify-end pt-2 border-t border-[#E7E9E3]">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || isGenderMismatch}
          >
            {isSubmitting ? 'Submitting…' : 'Submit Application'}
          </Button>
        </div>
      </form>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function FormSlugPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [form, setForm] = useState<PublicForm | null>(null);
  const [fetchStatus, setFetchStatus] = useState<'loading' | 'closed' | 'ready'>('loading');

  useEffect(() => {
    if (!slug) {
      setFetchStatus('closed');
      return;
    }
    fetch(`/api/public/registration-forms/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (res.status === 404 || res.status === 410) {
          setFetchStatus('closed');
          return;
        }
        const data = await res.json();
        if (data?.error) {
          setFetchStatus('closed');
          return;
        }
        setForm(data as PublicForm);
        setFetchStatus('ready');
      })
      .catch(() => {
        setFetchStatus('closed');
      });
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {fetchStatus === 'loading' && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#173D35] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {fetchStatus === 'closed' && <ClosedWindow />}

        {fetchStatus === 'ready' && form && (
          <>
            {form.formType === 'existing_student_onboarding' ? (
              <OnboardingForm form={form} />
            ) : (
              <NewAdmissionForm form={form} />
            )}
          </>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
