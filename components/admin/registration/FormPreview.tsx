'use client';

import React from 'react';
import type { OnboardingFormConfiguration, RegistrationFormConfiguration } from '@/lib/registration-config';

export interface FormPreviewProps {
  formType: 'existing_student_onboarding' | 'new_admission';
  title: string;
  welcomeMessage?: string;
  instructions?: string;
  batchNames: string[];
  onboardingConfig?: OnboardingFormConfiguration;
  admissionConfig?: Partial<RegistrationFormConfiguration>;
}

// Shared preview field components — purely presentational, non-interactive

function PreviewField({ label, placeholder, required }: { label: string; placeholder?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-semibold text-[#202923]">
        {label}
        {required && <span className="text-[#B42318] ml-1" aria-hidden="true">*</span>}
      </label>
      <div className="h-11 w-full rounded-lg border border-[#D4D8CE] bg-white px-3.5 flex items-center">
        <span className="text-sm text-[#737B75]/70">{placeholder ?? label}</span>
      </div>
    </div>
  );
}

function PreviewSelect({ label, options, required }: { label: string; options: string[]; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-semibold text-[#202923]">
        {label}
        {required && <span className="text-[#B42318] ml-1" aria-hidden="true">*</span>}
      </label>
      <div className="h-11 w-full rounded-lg border border-[#D4D8CE] bg-white px-3.5 flex items-center justify-between">
        <span className="text-sm text-[#737B75]/70">
          {options.length > 0 ? `Select — e.g. ${options[0]}` : 'Select an option'}
        </span>
        <svg className="h-4 w-4 text-[#737B75]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
}

function PreviewTextarea({ label, placeholder, required }: { label: string; placeholder?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-semibold text-[#202923]">
        {label}
        {required && <span className="text-[#B42318] ml-1" aria-hidden="true">*</span>}
      </label>
      <div className="h-20 w-full rounded-lg border border-[#D4D8CE] bg-white px-3.5 py-3 flex items-start">
        <span className="text-sm text-[#737B75]/70">{placeholder ?? label}</span>
      </div>
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-base font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-2 mb-4">
      {children}
    </h3>
  );
}

function OnboardingFields({ config, batchNames }: { config?: OnboardingFormConfiguration; batchNames: string[] }) {
  return (
    <div className="space-y-4">
      <SectionHeading>Your Details</SectionHeading>
      <PreviewField label="Full Name" placeholder="Your full name" required />
      <PreviewField label="Email Address" placeholder="name@example.com" required />
      {config?.showPhoneField !== false && (
        <PreviewField label="Phone Number" placeholder="+92 300 1234567" />
      )}
      <PreviewSelect
        label="Your Current Batch"
        options={batchNames}
        required
      />
      {config?.showStudentIdField && (
        <PreviewField
          label={config.studentIdLabel ?? 'Student Reference'}
          placeholder={config.studentIdPlaceholder ?? 'e.g. SN-B04-001'}
        />
      )}
    </div>
  );
}

function AdmissionFields({ config, batchNames }: { config?: Partial<RegistrationFormConfiguration>; batchNames: string[] }) {
  const fields = config?.fields;
  const genderOptions = config?.genderOptions?.map((o) => o.label) ?? ['Female', 'Male'];
  const timeZoneOptions = config?.timeZoneOptions?.map((o) => o.label) ?? ['Asia/Karachi (PKT UTC+5)'];

  return (
    <div className="space-y-6">
      {/* Personal details */}
      <div className="space-y-4">
        <SectionHeading>
          {config?.personalDetailsTitle ?? 'Personal Details'}
        </SectionHeading>
        <PreviewField
          label={fields?.fullName.label ?? 'Full Name'}
          placeholder={fields?.fullName.placeholder ?? 'Your full name'}
          required
        />
        <PreviewField
          label={fields?.email.label ?? 'Email Address'}
          placeholder={fields?.email.placeholder ?? 'name@example.com'}
          required
        />
        <PreviewField
          label={fields?.phone.label ?? 'Phone Number (including country code)'}
          placeholder={fields?.phone.placeholder ?? '+92 300 1234567'}
          required
        />
        <PreviewSelect
          label={fields?.gender.label ?? 'Gender'}
          options={genderOptions}
          required
        />
        <PreviewField
          label={fields?.age.label ?? 'Age'}
          placeholder={fields?.age.placeholder ?? 'e.g. 24'}
          required={fields?.age.required}
        />
        <PreviewField
          label={fields?.country.label ?? 'Country of Residence'}
          placeholder={fields?.country.placeholder ?? 'e.g. Pakistan, United Kingdom'}
          required={fields?.country.required}
        />
        <PreviewSelect
          label={fields?.timeZone.label ?? 'Local Time Zone'}
          options={timeZoneOptions}
        />
      </div>

      {/* Cohort & recital */}
      <div className="space-y-4">
        <SectionHeading>
          {config?.cohortRecitalTitle ?? 'Cohort & Recital Preference'}
        </SectionHeading>
        <PreviewSelect
          label={fields?.batch.label ?? 'Open Cohort(s) Accepting Registrations'}
          options={batchNames}
          required
        />
        <PreviewSelect
          label={fields?.recitalGroup.label ?? 'Choose Your Group for the Weekly Live Recitals'}
          options={
            config?.recitalOptions?.map((o) => `${o.label} — ${o.schedule}`) ?? [
              'Group 1 — 8:30 PM PKT every Saturday',
            ]
          }
          required
        />
      </div>

      {/* Study readiness */}
      <div className="space-y-4">
        <SectionHeading>
          {config?.studyReadinessTitle ?? 'Study Readiness'}
        </SectionHeading>
        <PreviewSelect
          label={fields?.arabicReadingLevel.label ?? 'Arabic Reading Fluency'}
          options={config?.arabicReadingOptions?.map((o) => o.label) ?? ['Fluent', 'Intermediate', 'Beginner']}
          required={fields?.arabicReadingLevel.required}
        />
        <PreviewSelect
          label={fields?.weeklyCommitment.label ?? 'Weekly Study Availability'}
          options={config?.weeklyCommitmentOptions?.map((o) => o.label) ?? ['4–5 hours / week']}
          required={fields?.weeklyCommitment.required}
        />
        <PreviewTextarea
          label={fields?.motivation.label ?? 'Why do you want to memorize?'}
          placeholder={fields?.motivation.placeholder ?? 'Share briefly what has motivated you to join this program…'}
          required={fields?.motivation.required}
        />
        <PreviewTextarea
          label={fields?.priorMutoonExperience.label ?? 'Prior Mutoon or Islamic Study Background (Optional)'}
          placeholder={fields?.priorMutoonExperience.placeholder ?? 'e.g. studied Al-Usool Ath-Thalaathah independently'}
        />
      </div>
    </div>
  );
}

export function FormPreview({
  formType,
  title,
  welcomeMessage,
  instructions,
  batchNames,
  onboardingConfig,
  admissionConfig,
}: FormPreviewProps) {
  return (
    <div className="bg-[#F7F5ED] rounded-xl p-4 sm:p-6">
      {/* Header bar */}
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-[#525D56]">
          Public Form Preview
        </span>
        <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E7E9E3] text-[#525D56]">
          Preview only — not interactive
        </span>
      </div>

      {/* Simulated public page */}
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-[#E7E9E3] overflow-hidden shadow-sm">
        {/* Page header */}
        <div className="bg-[#173D35] px-6 py-8 text-white">
          <h1 className="text-xl font-bold leading-snug">
            {title || 'Form Title'}
          </h1>
          {welcomeMessage && (
            <p className="mt-3 text-sm text-white/85 leading-relaxed">{welcomeMessage}</p>
          )}
        </div>

        {/* Body */}
        <div className="px-6 py-8 space-y-6">
          {instructions && (
            <div className="rounded-lg bg-[#F7F5ED] border border-[#E7E9E3] px-4 py-3">
              <p className="text-sm text-[#525D56] leading-relaxed">{instructions}</p>
            </div>
          )}

          {formType === 'existing_student_onboarding' ? (
            <OnboardingFields config={onboardingConfig} batchNames={batchNames} />
          ) : (
            <AdmissionFields config={admissionConfig} batchNames={batchNames} />
          )}

          {/* Submit */}
          <div className="pt-4 border-t border-[#E7E9E3]">
            <div
              className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#173D35] text-white text-sm font-medium opacity-60 cursor-not-allowed select-none"
              aria-disabled="true"
              title="Preview only — not interactive"
            >
              {admissionConfig?.submitLabel ?? 'Submit'}
            </div>
            <p className="mt-2 text-[11px] text-[#737B75]">
              This is a preview. The submit button is not functional here.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
