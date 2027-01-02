'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
import { FormSkeleton, Skeleton } from '@/components/ui/LoadingStates';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Batch, RegistrationApplication, WaitlistInterestRecord } from '@/types/domain';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import {
  DEFAULT_REGISTRATION_CONFIGURATION,
  mergeRegistrationConfiguration,
  type RegistrationFormConfiguration,
} from '@/lib/registration-config';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

type PublicRegistrationForm = {
  slug: string;
  title: string;
  description: string | null;
  instructions: string | null;
  configuration: RegistrationFormConfiguration;
  batches: Pick<Batch, 'id'>[];
};

export default function RegisterPage() {
  const {
    batches,
    enrollingBatches,
    submitApplication,
    submitWaitlistMock,
  } = useSabeel();

  const [registrationForm, setRegistrationForm] = useState<PublicRegistrationForm | null>(null);
  const [availableForms, setAvailableForms] = useState<PublicRegistrationForm[]>([]);
  const [formLoading, setFormLoading] = useState(true);
  const [formLoadError, setFormLoadError] = useState<string | null>(null);
  useEffect(() => {
    const formSlug = new URLSearchParams(window.location.search).get('form');

    // If a specific slug is given, redirect to /register/[slug] which handles
    // both onboarding and admission forms properly.
    if (formSlug) {
      window.location.replace(`/register/${encodeURIComponent(formSlug)}`);
      return;
    }

    // No slug — load the list of available published forms and redirect to the first one.
    fetch('/api/public/registration-forms')
      .then(async (response) => {
        const data = (await response.json()) as Record<string, unknown>;
        if (!response.ok || data.error) {
          throw new Error(typeof data.error === 'string' ? data.error : 'This registration form is unavailable.');
        }
        if (!Array.isArray(data)) {
          throw new Error('Unable to load available registration forms.');
        }

        // Redirect directly to the first available form by slug
        const first = data[0] as { slug?: string } | undefined;
        if (first?.slug) {
          window.location.replace(`/register/${encodeURIComponent(first.slug)}`);
          return;
        }

        // No published forms — show the closed/waitlist state
        const toPublicForm = (form: Record<string, unknown>): PublicRegistrationForm => {
          if (form.formType !== 'new_admission' || !Array.isArray(form.batches)) {
            return null as unknown as PublicRegistrationForm; // skip non-admission forms
          }
          return {
            slug: String(form.slug),
            title: typeof form.title === 'string' ? form.title : 'Student Registration',
            description: typeof form.description === 'string' ? form.description : null,
            instructions: typeof form.instructions === 'string' ? form.instructions : null,
            configuration: mergeRegistrationConfiguration(form.configuration),
            batches: form.batches as Pick<Batch, 'id'>[],
          };
        };
        const forms = data
          .map((form) => toPublicForm(form as Record<string, unknown>))
          .filter(Boolean) as PublicRegistrationForm[];
        if (forms.length === 1) setRegistrationForm(forms[0]);
        else setAvailableForms(forms);
      })
      .catch((error: unknown) => {
        setFormLoadError(error instanceof Error ? error.message : 'Unable to load this registration form.');
      })
      .finally(() => setFormLoading(false));
  }, []);

  const [preferredBatchId, setPreferredBatchId] = useState<string>(
    enrollingBatches[0]?.id ?? ''
  );

  // Real-mode: fetch actual enrolling batches from the DB
  const [realEnrollingBatches, setRealEnrollingBatches] = useState<Batch[] | null>(null);
  // Real-mode: fetch active (running) batches for the closed-window cohorts display
  const [realActiveBatches, setRealActiveBatches] = useState<Batch[] | null>(null);
  useEffect(() => {
    if (isMock) return;
    fetch('/api/public/batches?status=enrolling')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: unknown) => {
        if (Array.isArray(data)) setRealEnrollingBatches(data as Batch[]);
      })
      .catch(() => {
        // silent — page shows closed-window state until data loads
      });
    fetch('/api/public/batches?status=active')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: unknown) => {
        if (Array.isArray(data)) setRealActiveBatches(data as Batch[]);
      })
      .catch(() => {
        // silent
      });
  }, []);

  const allEnrollingBatches = isMock ? enrollingBatches : (realEnrollingBatches ?? []);
  const displayEnrollingBatches = registrationForm
    ? allEnrollingBatches.filter((batch) =>
        registrationForm.batches.some((formBatch) => formBatch.id === batch.id),
      )
    : allEnrollingBatches;

  // Resolve active enrolling batch dynamically even when batches open/close
  const activeBatch = useMemo(() => {
    if (displayEnrollingBatches.length === 0) return undefined;
    return (
      displayEnrollingBatches.find((b) => b.id === preferredBatchId) ??
      displayEnrollingBatches[0]
    );
  }, [displayEnrollingBatches, preferredBatchId]);

  const activeAudience = activeBatch?.audienceRestriction ?? 'sisters_only';
  const configuration =
    registrationForm?.configuration ?? DEFAULT_REGISTRATION_CONFIGURATION;
  const defaultTexts = configuration.textsFallback.length
    ? configuration.textsFallback
    : DEFAULT_REGISTRATION_CONFIGURATION.textsFallback;
  const recitalOptions =
    activeBatch?.recitalSlotOptions?.length
      ? activeBatch.recitalSlotOptions
      : configuration.recitalOptions;
  const textsCovered =
    (activeBatch?.curriculumTexts?.length ? activeBatch.curriculumTexts : null) ??
    defaultTexts;

  // Registration Form State
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'female' | 'male'>(
    activeAudience === 'brothers_only' ? 'male' : 'female'
  );
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [nationality, setNationality] = useState('');
  const [timeZone, setTimeZone] = useState(
    configuration.timeZoneOptions[0]?.value ?? 'Asia/Karachi (PKT UTC+5)',
  );
  const [recitalGroupPreference, setRecitalGroupPreference] = useState<string>(
    recitalOptions[0]?.value ?? 'group_1'
  );
  const [arabicReadingLevel, setArabicReadingLevel] = useState<
    RegistrationApplication['arabicReadingLevel']
  >(configuration.arabicReadingOptions[0]?.value ?? 'fluent_with_harakaat');
  const [weeklyCommitmentHours, setWeeklyCommitmentHours] = useState(
    configuration.weeklyCommitmentOptions[0]?.value ?? '5–7 hours / week',
  );
  const [priorMutoonExperience, setPriorMutoonExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [agreedExpectations, setAgreedExpectations] = useState(false);
  const [agreedPrivacyCovenant, setAgreedPrivacyCovenant] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedApp, setSubmittedApp] = useState<RegistrationApplication | null>(null);
  // Real-mode: store the reference code returned by the API
  const [submittedRefCode, setSubmittedRefCode] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Closed-Window Waitlist Form State
  const [waitName, setWaitName] = useState('');
  const [waitEmail, setWaitEmail] = useState('');
  const [waitCountry, setWaitCountry] = useState('');
  const [waitTimeZone, setWaitTimeZone] = useState('Asia/Karachi (PKT UTC+5)');
  const [waitLevel, setWaitLevel] = useState<Batch['level']>('Foundational');
  const [waitNotes, setWaitNotes] = useState('');
  const [waitError, setWaitError] = useState<string | null>(null);
  const [submittedWaitlist, setSubmittedWaitlist] =
    useState<WaitlistInterestRecord | null>(null);

  const selectedTimeZone = configuration.timeZoneOptions.some(
    (option) => option.value === timeZone,
  )
    ? timeZone
    : configuration.timeZoneOptions[0]?.value ?? 'Asia/Karachi (PKT UTC+5)';
  const selectedArabicReadingLevel = configuration.arabicReadingOptions.some(
    (option) => option.value === arabicReadingLevel,
  )
    ? arabicReadingLevel
    : configuration.arabicReadingOptions[0]?.value ?? 'fluent_with_harakaat';
  const selectedWeeklyCommitmentHours = configuration.weeklyCommitmentOptions.some(
    (option) => option.value === weeklyCommitmentHours,
  )
    ? weeklyCommitmentHours
    : configuration.weeklyCommitmentOptions[0]?.value ?? '5–7 hours / week';
  const selectedRecitalGroupPreference = recitalOptions.some(
    (option) => option.value === recitalGroupPreference,
  )
    ? recitalGroupPreference
    : recitalOptions[0]?.value ?? 'group_1';

  const isGenderMismatch =
    (activeAudience === 'sisters_only' && gender !== 'female') ||
    (activeAudience === 'brothers_only' && gender !== 'male');

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const fields = configuration.fields;
    if (!activeBatch) {
      nextErrors.batch = 'No cohort is currently open for registration.';
    }
    if (fields.email.required && !email.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (fields.fullName.required && fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (fields.age.required && !age.trim()) {
      nextErrors.age = 'Please enter a valid age.';
    } else if (
      age.trim() &&
      (Number.isNaN(Number(age.trim())) ||
        Number(age.trim()) < configuration.minimumAge ||
        Number(age.trim()) > configuration.maximumAge)
    ) {
      nextErrors.age = 'Please enter a valid age.';
    }
    if (activeAudience === 'sisters_only' && gender !== 'female') {
      nextErrors.gender = `${activeBatch?.name ?? 'This cohort'} is strictly a Sisters-Only cohort.`;
    } else if (activeAudience === 'brothers_only' && gender !== 'male') {
      nextErrors.gender = `${activeBatch?.name ?? 'This cohort'} is strictly a Brothers-Only cohort.`;
    }
    if (fields.phone.required && phone.trim().length < 6) {
      nextErrors.phone = 'Please enter your phone number including country code.';
    }
    if (fields.country.required && country.trim().length < 2) {
      nextErrors.country = 'Please enter your country of residence.';
    }
    if (fields.nationality.required && nationality.trim().length < 2) {
      nextErrors.nationality = 'Please enter your nationality.';
    }
    if (fields.timeZone.required && !timeZone) {
      nextErrors.timeZone = 'Please select your time zone.';
    }
    if (fields.recitalGroup.required && !recitalGroupPreference) {
      nextErrors.recitalGroup = 'Please select a recital group.';
    }
    if (fields.motivation.required && motivation.trim().length < 8) {
      nextErrors.motivation = 'Please share briefly why you want to memorize Mutoon.';
    }
    if (!agreedExpectations) {
      nextErrors.agreedExpectations =
        'Please confirm that you agree to the program expectations.';
    }
    if (!agreedPrivacyCovenant) {
      nextErrors.agreedPrivacyCovenant =
        'Please confirm your agreement to the recording privacy and amanah precautions.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBatch || !validate()) return;

    if (isMock && !registrationForm) {
      const app = submitApplication({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        age: age.trim(),
        gender,
        nationality: nationality.trim(),
        country: country.trim(),
        timeZone,
        preferredBatchId: activeBatch.id,
        preferredBatchName: activeBatch.name,
        recitalGroupPreference,
        arabicReadingLevel,
        priorMutoonExperience: priorMutoonExperience.trim() || 'None listed',
        motivation: motivation.trim(),
        weeklyCommitmentHours,
        agreedExpectations,
        agreedPrivacyCovenant,
      });
      setSubmittedApp(app);
    } else {
      setIsSubmitting(true);
      setSubmitError(null);
      apiFetch<{ referenceCode: string }>('/api/registrations', {
        method: 'POST',
        skipAuth: true,
        body: {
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
          ...(registrationForm && { formSlug: registrationForm.slug }),
        },
      })
        .then((data) => {
          setSubmittedRefCode(data.referenceCode);
        })
        .catch((err: unknown) => {
          if (err instanceof ApiClientError) {
            setSubmitError(err.message);
          } else {
            setSubmitError('حدث خطأ أثناء إرسال الطلب. يرجى المحاولة مرة أخرى.');
          }
        })
        .finally(() => {
          setIsSubmitting(false);
        });
    }
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      waitName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(waitEmail.trim()) ||
      waitCountry.trim().length < 2
    ) {
      setWaitError('Please enter your full name, valid email address, and country.');
      return;
    }
    setWaitError(null);

    if (isMock) {
      const record = submitWaitlistMock({
        fullName: waitName.trim(),
        email: waitEmail.trim(),
        country: waitCountry.trim(),
        timeZone: waitTimeZone,
        preferredLevel: waitLevel,
        notes: waitNotes.trim() || undefined,
      });
      setSubmittedWaitlist(record);
      return;
    }

    // Real mode — persist to the database via the public API
    try {
      const row = await fetch('/api/public/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: waitName.trim(),
          email: waitEmail.trim(),
          country: waitCountry.trim(),
          timeZone: waitTimeZone,
          preferredLevel: waitLevel,
          notes: waitNotes.trim() || undefined,
        }),
      }).then(async (res) => {
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload?.error ?? 'Failed to submit waitlist request.');
        }
        return res.json();
      });
      // Shape returned matches WaitlistInterestRecord closely enough for the success UI
      setSubmittedWaitlist({
        id: row.id,
        fullName: row.fullName ?? waitName.trim(),
        email: row.email ?? waitEmail.trim(),
        country: row.country ?? waitCountry.trim(),
        timeZone: row.timeZone ?? waitTimeZone,
        preferredLevel: row.preferredLevel ?? waitLevel,
        notes: row.notes ?? undefined,
        submittedAt: row.submittedAt ?? new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      setWaitError(err instanceof Error ? err.message : 'Failed to submit. Please try again.');
    }
  };

  if (formLoading || formLoadError) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
        <PublicHeader />
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
          {formLoading ? (
            <FormSkeleton message="Loading registration form…" />
          ) : (
            <section className="bg-white border border-[#E7E9E3] rounded-xl p-6">
              <h1 className="text-xl font-semibold text-[#173D35]">Registration form unavailable</h1>
              <p className="mt-2 text-sm text-[#525D56]">
                We could not load the registration details. Please try again or view general registration.
              </p>
              <Link className="inline-block mt-4 text-sm text-[#173D35] underline" href="/register">
                View general registration
              </Link>
            </section>
          )}
        </main>
        <PublicFooter />
      </div>
    );
  }

  if (!registrationForm && availableForms.length > 1) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
        <PublicHeader />
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#1E6B4B]">Admissions Open</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35]">
              Choose a Registration Form
            </h1>
            <p className="text-sm text-[#525D56]">
              Select an intake to apply for. Each form lists the batches currently accepting
              applications.
            </p>
          </div>
          <div className="grid gap-4">
            {availableForms.map((form) => (
              <section
                key={form.slug}
                className="bg-white border border-[#E7E9E3] rounded-xl p-5 space-y-3"
              >
                <div>
                  <h2 className="text-lg font-semibold text-[#173D35]">{form.title}</h2>
                  {form.description && (
                    <p className="mt-1 text-sm text-[#525D56]">{form.description}</p>
                  )}
                  <p className="mt-2 text-xs text-[#737B75]">
                    Available batches:{' '}
                    {form.batches
                      .map(
                        (batch) =>
                          allEnrollingBatches.find((item) => item.id === batch.id)?.code ??
                          'Open intake',
                      )
                      .join(', ')}
                  </p>
                </div>
                <Link
                  href={`/register?form=${encodeURIComponent(form.slug)}`}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-white text-xs font-medium hover:bg-[#12312A]"
                >
                  Open Application
                </Link>
              </section>
            ))}
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const activeCohorts = isMock
    ? batches.filter((b) => b.status === 'active')
    : (realActiveBatches ?? []);
  const cohortsLoading = !isMock && realActiveBatches === null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {registrationForm && (
          <section className="bg-white border border-[#E7E9E3] rounded-xl p-6 space-y-2">
            <p className="text-xs font-medium text-[#1E6B4B]">New Student Admissions</p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              {registrationForm.title}
            </h1>
            {registrationForm.description && (
              <p className="text-sm text-[#525D56]">{registrationForm.description}</p>
            )}
            {registrationForm.instructions && (
              <p className="text-sm text-[#525D56] whitespace-pre-line">
                {registrationForm.instructions}
              </p>
            )}
          </section>
        )}
        {!activeBatch ? (
          /* STATE B: ALL ADMISSIONS CLOSED — NEXT COHORT WAITLIST */
          <>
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
                  Enrollment for the most recent intake has concluded and active cohorts have begun
                  their weekly memorization, Thathbeet, and live recital schedules. When
                  administration opens registration for the next cohort, this page will
                  automatically reopen for applications.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {cohortsLoading
                  ? [0, 1, 2].map((i) => (
                      <Skeleton
                        key={i}
                        className="h-[86px] rounded-lg bg-[#FAF8F2]/70"
                      />
                    ))
                  : activeCohorts.map((b) => (
                  <div
                    key={b.id}
                    className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1"
                  >
                    <p className="font-mono-tabular text-[#737B75]">
                      {b.code} · {b.level}
                    </p>
                    <p className="text-sm font-semibold text-[#202923]">{b.name}</p>
                    <p className="text-[#525D56]">Classes In Session · {b.timeZone}</p>
                  </div>
                ))}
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

            {submittedWaitlist ? (
              <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-6 h-6 text-[#1E6B4B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-xl font-semibold text-[#202923]">
                      Added to Next Intake Waitlist
                    </h2>
                    <p className="text-sm text-[#525D56]">
                      Jazaakillahu khayran,{' '}
                      <strong className="text-[#202923]">{submittedWaitlist.fullName}</strong>. We
                      have recorded your interest ({submittedWaitlist.email}) for the next{' '}
                      <strong className="text-[#202923]">
                        {submittedWaitlist.preferredLevel}
                      </strong>{' '}
                      intake and will notify you when admissions open, In sha&apos; Allah.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSubmittedWaitlist(null);
                    setWaitName('');
                    setWaitEmail('');
                    setWaitCountry('');
                    setWaitNotes('');
                  }}
                >
                  Register Another Waitlist Request
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleWaitlistSubmit}
                noValidate
                className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-5"
              >
                <div className="border-b border-[#E7E9E3] pb-4 flex items-start gap-3">
                  <Bell className="w-5 h-5 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#173D35]">
                      Join Next Cohort Notification Waitlist
                    </h2>
                    <p className="text-xs text-[#737B75] mt-1">
                      Leave your details to receive an announcement when registration opens for the
                      upcoming batch.
                    </p>
                  </div>
                </div>

                {waitError && (
                  <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{waitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FieldWrapper label="Full Name" htmlFor="w-name" required>
                    <Input
                      id="w-name"
                      value={waitName}
                      onChange={(e) => setWaitName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Email Address" htmlFor="w-email" required>
                    <Input
                      id="w-email"
                      type="email"
                      value={waitEmail}
                      onChange={(e) => setWaitEmail(e.target.value)}
                      placeholder="name@example.com"
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Country" htmlFor="w-country" required>
                    <Input
                      id="w-country"
                      value={waitCountry}
                      onChange={(e) => setWaitCountry(e.target.value)}
                      placeholder="e.g. Pakistan, United Kingdom"
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Preferred Level" htmlFor="w-level">
                    <Select
                      id="w-level"
                      value={waitLevel}
                      onChange={(e) => setWaitLevel(e.target.value as Batch['level'])}
                    >
                      <option value="Foundational">Level 1 / Foundational</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </Select>
                  </FieldWrapper>
                </div>

                <FieldWrapper label="Time Zone" htmlFor="w-tz">
                  <Select
                    id="w-tz"
                    value={waitTimeZone}
                    onChange={(e) => setWaitTimeZone(e.target.value)}
                  >
                    <option value="Asia/Karachi (PKT UTC+5)">Asia/Karachi (PKT UTC+5)</option>
                    <option value="Asia/Riyadh (UTC+3)">Asia/Riyadh (UTC+3)</option>
                    <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
                    <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
                  </Select>
                </FieldWrapper>

                <FieldWrapper label="Notes (Optional)" htmlFor="w-notes">
                  <Textarea
                    id="w-notes"
                    rows={2}
                    value={waitNotes}
                    onChange={(e) => setWaitNotes(e.target.value)}
                    placeholder="Any prior Mutoon background or preferred recital window..."
                  />
                </FieldWrapper>

                <div className="flex justify-end">
                  <Button type="submit" size="lg">
                    Notify Me When Registration Opens
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : (
          /* STATE A: REGISTRATION OPEN FOR ACTIVE ENROLLING BATCH(ES) */
          <>
            <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden">
              <div className={activeBatch.bannerImageUrl ? 'grid grid-cols-1 lg:grid-cols-12' : 'block'}>
                {activeBatch.bannerImageUrl && (
                <div className="lg:col-span-5 bg-[#FAF8F2] border-b lg:border-b-0 lg:border-r border-[#E7E9E3] p-5 flex items-center justify-center">
                  <div className="relative w-full max-w-[340px] aspect-[3/4] rounded-lg overflow-hidden border border-[#E7E9E3] bg-[#FFFFFF]">
                    <Image
                      src={activeBatch.bannerImageUrl}
                      alt={`Official Sabeelun Najaah registration banner for ${activeBatch.name}`}
                      fill
                      priority
                      referrerPolicy="no-referrer"
                      className="object-contain"
                    />
                  </div>
                </div>
              )}

                <div className={activeBatch.bannerImageUrl ? 'lg:col-span-7 p-6 sm:p-8 space-y-5' : 'p-6 sm:p-8 space-y-5'}>
                  <div className="space-y-2 border-b border-[#E7E9E3] pb-4">
                    <p className="text-xs font-medium text-[#1E6B4B]">
                      {configuration.registrationLabel} ·{' '}
                      {activeAudience === 'sisters_only'
                        ? 'Sisters Only'
                        : activeAudience === 'brothers_only'
                        ? 'Brothers Only'
                        : 'Open Cohort'}{' '}
                      {activeBatch.registrationDeadline
                        ? `· Deadline ${activeBatch.registrationDeadline}`
                        : ''}
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
                      {activeBatch.name}
                    </h1>
                    <p className="text-sm text-[#525D56] leading-relaxed">
                      {activeBatch.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-[#173D35]">{configuration.supervisionLabel}</p>
                      <p className="text-[#202923] font-medium">
                        {activeBatch.supervisors ??
                          configuration.supervisionFallback}
                      </p>
                      <p className="text-[#737B75]">
                        Cohort Start: {activeBatch.startDate} · {activeBatch.code}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1">
                      <p className="font-semibold text-[#173D35]">{configuration.lessonsLabel}</p>
                      <p className="text-[#202923] font-medium">{configuration.lessonsText}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <p className="font-semibold text-[#202923] inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                        <span>{configuration.textsLabel}</span>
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
                        <span>{configuration.recitalLabel}</span>
                      </p>
                      <ul className="space-y-1 text-[#525D56]">
                        {recitalOptions.map((grp) => (
                          <li key={grp.value}>
                            <strong className="text-[#202923]">{grp.label}:</strong> {grp.schedule}
                          </li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-[#737B75] pt-1">
                        Exams at the end of each module · Certificate upon completion.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {submittedApp || submittedRefCode ? (
              <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-6 h-6 text-[#1E6B4B] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-xl font-semibold text-[#202923]">
                      Application Submitted, Alhamdulillah
                    </h2>
                    <p className="text-sm text-[#525D56]">
                      Your {activeBatch.code} registration has been recorded for{' '}
                      <span className="font-medium text-[#202923]">
                        {submittedApp ? submittedApp.fullName : fullName}
                      </span>
                      . Because SABEEL replaces WhatsApp groups with a private portal, no salam
                      voice note is needed to confirm your application.
                    </p>
                  </div>
                </div>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#737B75]">Application Reference Code</p>
                    <p className="font-mono-tabular text-lg font-semibold text-[#173D35] mt-0.5">
                      {submittedApp ? submittedApp.referenceCode : submittedRefCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737B75]">Chosen Recital Group</p>
                    <p className="font-medium text-[#202923] mt-0.5">
                      {submittedApp
                        ? (() => {
                            const meta = recitalOptions.find(
                              (g) => g.value === submittedApp.recitalGroupPreference,
                            );
                            return meta ? `${meta.label} — ${meta.schedule}` : 'Group 1';
                          })()
                        : (() => {
                            const meta = recitalOptions.find(
                              (g) => g.value === recitalGroupPreference,
                            );
                            return meta ? `${meta.label} — ${meta.schedule}` : 'Group 1';
                          })()}
                    </p>
                    <p className="text-xs text-[#737B75] mt-0.5">
                      Please take note of your chosen group number.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737B75]">Cohort Applied For</p>
                    <p className="font-medium text-[#202923] mt-0.5">
                      {submittedApp ? submittedApp.assignedBatchName : activeBatch.name}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/status?ref=${encodeURIComponent(submittedApp ? submittedApp.referenceCode : (submittedRefCode ?? ''))}`}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A]"
                  >
                    Track Application Status
                  </Link>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubmittedApp(null);
                      setSubmittedRefCode(null);
                      setSubmitError(null);
                      setEmail('');
                      setFullName('');
                      setAge('');
                      setPhone('');
                      setCountry('');
                      setNationality('');
                      setPriorMutoonExperience('');
                      setMotivation('');
                      setAgreedExpectations(false);
                      setAgreedPrivacyCovenant(false);
                    }}
                  >
                    Submit Another Application
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6"
              >
                <div className="border-b border-[#E7E9E3] pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#173D35]">
                      {activeBatch.code} Registration Form
                    </h2>
                    <p className="text-xs text-[#737B75] mt-1">
                      Applying for {activeBatch.name}. Fields marked with * are required.
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-md px-2.5 py-1 self-start">
                    {activeBatch.level}
                  </span>
                </div>

                <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
                  <h3 className="text-sm font-semibold text-[#173D35]">
                    1. {configuration.personalDetailsTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <FieldWrapper
                    label={configuration.fields.email.label}
                    htmlFor="reg-email"
                    required={configuration.fields.email.required}
                    error={errors.email}
                  >
                    <Input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={configuration.fields.email.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.fullName.label}
                    htmlFor="reg-name"
                    required={configuration.fields.fullName.required}
                    error={errors.fullName}
                  >
                    <Input
                      id="reg-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={configuration.fields.fullName.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper label={configuration.fields.age.label} htmlFor="reg-age" required={configuration.fields.age.required} error={errors.age}>
                    <Input
                      id="reg-age"
                      type="number"
                      min={configuration.minimumAge}
                      max={configuration.maximumAge}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder={configuration.fields.age.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.phone.label}
                    htmlFor="reg-phone"
                    required={configuration.fields.phone.required}
                    error={errors.phone}
                  >
                    <Input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={configuration.fields.phone.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.country.label}
                    htmlFor="reg-country"
                    required={configuration.fields.country.required}
                    error={errors.country}
                  >
                    <Input
                      id="reg-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder={configuration.fields.country.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.nationality.label}
                    htmlFor="reg-nationality"
                    required={configuration.fields.nationality.required}
                    error={errors.nationality}
                  >
                    <Input
                      id="reg-nationality"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      placeholder={configuration.fields.nationality.placeholder}
                    />
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.timeZone.label}
                    htmlFor="reg-tz"
                    required={configuration.fields.timeZone.required}
                    error={errors.timeZone}
                    hint={`Batch anchor time zone: ${activeBatch.timeZone}`}
                  >
                    <Select
                      id="reg-tz"
                      value={timeZone}
                      onChange={(e) => setTimeZone(e.target.value)}
                    >
                      {configuration.timeZoneOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.batch.label}
                    htmlFor="reg-batch"
                    required={configuration.fields.batch.required}
                  >
                    <Select
                      id="reg-batch"
                      value={activeBatch.id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setPreferredBatchId(nextId);
                        const nextB = displayEnrollingBatches.find((item) => item.id === nextId);
                        if (nextB?.audienceRestriction === 'brothers_only') {
                          setGender('male');
                        } else if (nextB?.audienceRestriction === 'sisters_only') {
                          setGender('female');
                        }
                        const nextSlot =
                          nextB?.recitalSlotOptions?.[0]?.value ??
                          configuration.recitalOptions[0]?.value ??
                          DEFAULT_REGISTRATION_CONFIGURATION.recitalOptions[0].value;
                        setRecitalGroupPreference(nextSlot);
                      }}
                    >
                      {displayEnrollingBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.name}
                        </option>
                      ))}
                    </Select>
                  </FieldWrapper>
                  </div>
                </section>

                {/* Gender */}
                <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
                  <h3 className="text-sm font-semibold text-[#173D35]">
                    2. {configuration.cohortRecitalTitle}
                  </h3>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#202923]">
                    {configuration.fields.gender.label}{' '}
                    {configuration.fields.gender.required && (
                      <span className="text-[#B42318]">*</span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    {configuration.genderOptions.map((g) => (
                      <label
                        key={g.value}
                        className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                          gender === g.value
                            ? 'border-[#173D35] bg-[#FAF8F2] text-[#173D35] font-medium'
                            : 'border-[#D4D8CE] bg-[#FFFFFF] text-[#202923]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g.value}
                          checked={gender === g.value}
                          onChange={() => setGender(g.value as 'female' | 'male')}
                          className="accent-[#173D35]"
                        />
                        <span>{g.label}</span>
                      </label>
                    ))}
                  </div>
                  {isGenderMismatch && (
                    <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {activeBatch.name} is strictly a{' '}
                        {activeAudience === 'sisters_only' ? 'Sisters-Only' : 'Brothers-Only'}{' '}
                        cohort.
                      </span>
                    </div>
                  )}
                  {errors.gender && !isGenderMismatch && (
                    <p className="text-xs text-[#B42318] font-medium">{errors.gender}</p>
                  )}
                </div>

                {/* Weekly Live Recital Group Selection */}
                <div className="space-y-2.5">
                  <div>
                    <p className="text-sm font-medium text-[#202923]">
                      {configuration.fields.recitalGroup.label}{' '}
                      {configuration.fields.recitalGroup.required && (
                        <span className="text-[#B42318]">*</span>
                      )}
                    </p>
                    <p className="text-xs text-[#737B75] mt-0.5">
                      Please remember and take note of the group number you select, In sha&apos;
                      Allah.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {recitalOptions.map((grp) => (
                      <label
                        key={grp.value}
                        className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          recitalGroupPreference === grp.value
                            ? 'border-[#173D35] bg-[#FAF8F2]'
                            : 'border-[#D4D8CE] bg-[#FFFFFF] hover:bg-[#FAF8F2]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="recitalGroup"
                          value={grp.value}
                          checked={recitalGroupPreference === grp.value}
                          onChange={() => setRecitalGroupPreference(grp.value)}
                          className="mt-1 accent-[#173D35]"
                        />
                        <div className="text-xs space-y-0.5">
                          <p className="font-semibold text-[#173D35]">{grp.label}</p>
                          <p className="text-[#525D56]">{grp.schedule}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  {errors.recitalGroup && (
                    <p className="text-xs text-[#B42318]">{errors.recitalGroup}</p>
                  )}
                </div>
                </section>

                <section className="space-y-4 border-b border-[#E7E9E3] pb-5">
                  <h3 className="text-sm font-semibold text-[#173D35]">
                    3. {configuration.studyReadinessTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <FieldWrapper
                    label={configuration.fields.arabicReadingLevel.label}
                    htmlFor="reg-arabic"
                    required={configuration.fields.arabicReadingLevel.required}
                  >
                    <Select
                      id="reg-arabic"
                      value={arabicReadingLevel}
                      onChange={(e) =>
                        setArabicReadingLevel(
                          e.target.value as RegistrationApplication['arabicReadingLevel']
                        )
                      }
                    >
                      {configuration.arabicReadingOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper
                    label={configuration.fields.weeklyCommitment.label}
                    htmlFor="reg-hours"
                    required={configuration.fields.weeklyCommitment.required}
                  >
                    <Select
                      id="reg-hours"
                      value={weeklyCommitmentHours}
                      onChange={(e) => setWeeklyCommitmentHours(e.target.value)}
                    >
                      {configuration.weeklyCommitmentOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </Select>
                  </FieldWrapper>
                </div>

                <FieldWrapper
                  label={configuration.fields.motivation.label}
                  htmlFor="reg-motivation"
                  required={configuration.fields.motivation.required}
                  error={errors.motivation}
                >
                  <Textarea
                    id="reg-motivation"
                    rows={3}
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                    placeholder={configuration.fields.motivation.placeholder}
                  />
                </FieldWrapper>

                <FieldWrapper
                  label={configuration.fields.priorMutoonExperience.label}
                  htmlFor="reg-prior"
                  required={configuration.fields.priorMutoonExperience.required}
                >
                  <Input
                    id="reg-prior"
                    value={priorMutoonExperience}
                    onChange={(e) => setPriorMutoonExperience(e.target.value)}
                    placeholder={configuration.fields.priorMutoonExperience.placeholder}
                  />
                </FieldWrapper>
                </section>

                {/* Program Expectations Covenant */}
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#173D35]">
                    4. {configuration.commitmentsTitle} <span className="text-[#B42318]">*</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#525D56] list-disc pl-4 leading-relaxed">
                    {configuration.commitments.map((commitment) => (
                      <li key={commitment}>{commitment}</li>
                    ))}
                  </ul>
                  <label className="flex items-start gap-2.5 text-sm text-[#202923] pt-2 border-t border-[#E7E9E3] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedExpectations}
                      onChange={(e) => setAgreedExpectations(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#173D35]"
                    />
                    <span className="font-medium">{configuration.commitmentsCheckbox}</span>
                  </label>
                  {errors.agreedExpectations && (
                    <p className="text-xs text-[#B42318] font-medium">
                      {errors.agreedExpectations}
                    </p>
                  )}
                </div>

                {/* Privacy & Amanah Precautions */}
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#173D35]">
                      {configuration.privacyTitle}{' '}
                      <span className="text-[#B42318]">*</span>
                    </h3>
                  </div>
                  <div className="space-y-2 text-xs text-[#525D56] leading-relaxed">
                    <p>{configuration.privacyText}</p>
                  </div>
                  <label className="flex items-start gap-2.5 text-sm text-[#202923] pt-2 border-t border-[#E7E9E3] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedPrivacyCovenant}
                      onChange={(e) => setAgreedPrivacyCovenant(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#173D35]"
                    />
                    <span className="font-medium">{configuration.privacyCheckbox}</span>
                  </label>
                  {errors.agreedPrivacyCovenant && (
                    <p className="text-xs text-[#B42318] font-medium">
                      {errors.agreedPrivacyCovenant}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  {submitError && (
                    <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3 mr-auto">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                  )}
                  <Button type="submit" size="lg" disabled={isGenderMismatch || isSubmitting}>
                    {isSubmitting ? 'Submitting…' : configuration.submitLabel}
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
