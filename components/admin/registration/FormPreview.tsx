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

// Non-interactive field replicas that exactly match the real /register/[slug] page styling

function PreviewInput({ label, placeholder, required }: { label: string; placeholder?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#202923]">
        {label}{required && <span className="text-[#B42318] ml-0.5">*</span>}
      </label>
      <div className="h-10 w-full rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-3.5 flex items-center">
        <span className="text-sm text-[#737B75]">{placeholder ?? label}</span>
      </div>
    </div>
  );
}

function PreviewSelect({ label, options, required }: { label: string; options: string[]; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#202923]">
        {label}{required && <span className="text-[#B42318] ml-0.5">*</span>}
      </label>
      <div className="h-10 w-full rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-3.5 flex items-center justify-between">
        <span className="text-sm text-[#737B75]">{options[0] ?? 'Select…'}</span>
        <svg className="h-4 w-4 text-[#737B75] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </div>
    </div>
  );
}

function PreviewTextarea({ label, placeholder, required }: { label: string; placeholder?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#202923]">
        {label}{required && <span className="text-[#B42318] ml-0.5">*</span>}
      </label>
      <div className="h-20 w-full rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-3.5 py-2.5 flex items-start">
        <span className="text-sm text-[#737B75]">{placeholder ?? label}</span>
      </div>
    </div>
  );
}

function OnboardingPreview({ title, instructions, config, batchNames }: {
  title: string; instructions?: string; config?: OnboardingFormConfiguration; batchNames: string[];
}) {
  const fields = config?.fields;
  const phoneEnabled = fields?.phone?.enabled ?? config?.showPhoneField ?? true;
  const timeZoneEnabled = fields?.timeZone?.enabled ?? true;
  const studentIdEnabled = fields?.studentId?.enabled ?? config?.showStudentIdField ?? false;
  return (
    <div className="space-y-6">
      {/* Hero card */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden">
        <div className="p-6 space-y-3">
          <div className="space-y-2 border-b border-[#E7E9E3] pb-4">
            <p className="text-xs font-medium text-[#1E6B4B]">Existing Student Onboarding · Sabeelun Najaah</p>
            <h1 className="font-display text-xl font-semibold text-[#173D35]">{title || 'Onboarding Form'}</h1>
            {config?.welcomeMessage && <p className="text-sm text-[#525D56] leading-relaxed">{config.welcomeMessage}</p>}
          </div>
          {instructions && <p className="text-sm text-[#525D56] leading-relaxed">{instructions}</p>}
        </div>
      </div>

      {/* Form card */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-5">
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">Your Information</h2>
          <p className="text-xs text-[#737B75] mt-1">Fields marked with * are required.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <PreviewInput label={fields?.fullName?.label ?? 'Full Name'} placeholder={fields?.fullName?.placeholder ?? 'Your full name'} required />
          <PreviewInput label={fields?.email?.label ?? 'Email Address'} placeholder={fields?.email?.placeholder ?? 'name@example.com'} required />
        </div>
        {phoneEnabled && (
          <PreviewInput label={fields?.phone?.label ?? 'WhatsApp Number'} placeholder={fields?.phone?.placeholder ?? '+92 300 1234567'} required />
        )}
        <PreviewSelect label={fields?.batch?.label ?? 'Your Current Batch'} options={batchNames.length ? batchNames : ['Select your batch…']} required />
        {timeZoneEnabled && (
          <PreviewSelect label={fields?.timeZone?.label ?? 'Time Zone'} options={['Asia/Karachi (PKT UTC+5)']} />
        )}
        {studentIdEnabled && (
          <PreviewInput label={fields?.studentId?.label ?? config?.studentIdLabel ?? 'Student Reference'} placeholder={fields?.studentId?.placeholder ?? config?.studentIdPlaceholder ?? 'e.g. SN-B04-001'} />
        )}
        <div className="flex justify-end pt-2 border-t border-[#E7E9E3]">
          <div className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium opacity-60 cursor-not-allowed select-none">
            Register
          </div>
        </div>
      </div>
    </div>
  );
}

function AdmissionPreview({ title, instructions, config, batchNames }: {
  title: string; instructions?: string; config?: Partial<RegistrationFormConfiguration>; batchNames: string[];
}) {
  const fields = config?.fields;
  const genderOptions = config?.genderOptions?.map((o) => o.label) ?? ['Female', 'Male'];
  const timeZoneOptions = config?.timeZoneOptions?.map((o) => o.label) ?? ['Asia/Karachi (PKT UTC+5)'];

  return (
    <div className="space-y-6">
      {/* Hero card — matches real NewAdmissionForm hero layout */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
        <div className="space-y-2 border-b border-[#E7E9E3] pb-4">
          <p className="text-xs font-medium text-[#1E6B4B]">
            Registration Open · {batchNames[0] ?? 'Cohort'}
          </p>
          <h1 className="font-display text-xl font-semibold text-[#173D35]">{title || 'Admission Form'}</h1>
          {instructions && <p className="text-sm text-[#525D56] leading-relaxed">{instructions}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5">
            <p className="font-semibold text-[#173D35]">{config?.supervisionLabel ?? 'Program Supervision'}</p>
            <p className="text-[#202923] font-medium mt-1">{config?.supervisionFallback ?? 'Ustadha Umm Hudhayfah & Ustadha Umm Abdullah'}</p>
          </div>
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5">
            <p className="font-semibold text-[#173D35]">{config?.lessonsLabel ?? 'Explanations & Lessons'}</p>
            <p className="text-[#202923] font-medium mt-1">Recorded lectures of Shaykh Sa&apos;eed Hassan</p>
          </div>
        </div>
      </div>

      {/* Form sections */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-6">
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">{config?.personalDetailsTitle ?? '1. Personal Details'}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <PreviewInput label={fields?.email.label ?? 'Email Address'} placeholder="name@example.com" required />
          <PreviewInput label={fields?.fullName.label ?? 'Full Name'} placeholder="Your full name" required />
          <PreviewInput label={fields?.age.label ?? 'Age'} placeholder="e.g. 24" required={fields?.age.required} />
          <PreviewInput label={fields?.phone.label ?? 'Phone Number'} placeholder="+92 300 1234567" required />
          <PreviewInput label={fields?.country.label ?? 'Country of Residence'} placeholder="e.g. Pakistan" required={fields?.country.required} />
          <PreviewInput label={fields?.nationality.label ?? 'Nationality'} placeholder="e.g. Pakistani" required={fields?.nationality.required} />
          <PreviewSelect label={fields?.timeZone.label ?? 'Time Zone'} options={timeZoneOptions} />
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-5">
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">{config?.cohortRecitalTitle ?? '2. Cohort & Recital Preference'}</h2>
        </div>
        <PreviewSelect label={fields?.batch.label ?? 'Open Cohort(s)'} options={batchNames.length ? batchNames : ['Select cohort…']} required />
        <PreviewSelect label={fields?.gender.label ?? 'Gender'} options={genderOptions} required />
        <PreviewSelect
          label={fields?.recitalGroup.label ?? 'Choose Your Recital Group'}
          options={config?.recitalOptions?.map((o) => `${o.label} — ${o.schedule}`) ?? ['Group 1 — 8:30 PM PKT Saturdays']}
          required
        />
      </div>

      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-5">
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">{config?.studyReadinessTitle ?? '3. Arabic Reading & Background'}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <PreviewSelect label={fields?.arabicReadingLevel.label ?? 'Arabic Reading Fluency'} options={['Fluent with Harakaat', 'Intermediate', 'Beginner']} required={fields?.arabicReadingLevel.required} />
          <PreviewSelect label={fields?.weeklyCommitment.label ?? 'Weekly Study Availability'} options={['5–7 hours / week']} required={fields?.weeklyCommitment.required} />
        </div>
        <PreviewTextarea label={fields?.motivation.label ?? 'Why do you want to memorize?'} placeholder="Share briefly…" required={fields?.motivation.required} />
      </div>

      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
        <div className="border-b border-[#E7E9E3] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">{config?.commitmentsTitle ?? '4. Program Commitments'}</h2>
        </div>
        {config?.commitmentsEnabled !== false ? (
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
            <p className="text-xs text-[#737B75] italic">Commitment checkboxes will appear here.</p>
          </div>
        ) : (
          <p className="text-xs text-[#737B75] italic">Commitments section is disabled for this form.</p>
        )}
        {config?.privacyEnabled !== false && (
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-[#173D35]">{config?.privacyTitle ?? 'Recording Privacy & Amanah Precautions'}</p>
            {config?.privacyText && <p className="text-xs text-[#525D56]">{config.privacyText}</p>}
            <p className="text-xs text-[#737B75] italic">Privacy checkbox will appear here.</p>
          </div>
        )}
        <div className="flex justify-end pt-2 border-t border-[#E7E9E3]">
          <div className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium opacity-60 cursor-not-allowed select-none">
            {config?.submitLabel ?? 'Submit Application'}
          </div>
        </div>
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
    <div className="bg-[#F7F5ED] rounded-xl p-3 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-semibold text-[#525D56] uppercase tracking-wide">Public Form Preview</span>
        <span className="ml-auto text-[11px] text-[#737B75] bg-[#E7E9E3] px-2 py-0.5 rounded-full">Not interactive</span>
      </div>
      <div className="max-w-2xl mx-auto space-y-4 overflow-y-auto max-h-[70vh] pr-1">
        {formType === 'existing_student_onboarding' ? (
          <OnboardingPreview
            title={title}
            instructions={instructions ?? onboardingConfig?.instructions}
            config={onboardingConfig}
            batchNames={batchNames}
          />
        ) : (
          <AdmissionPreview
            title={title}
            instructions={instructions}
            config={admissionConfig}
            batchNames={batchNames}
          />
        )}
      </div>
    </div>
  );
}
