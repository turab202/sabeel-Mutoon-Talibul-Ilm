'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import OnboardingFormBuilder, {
  type OnboardingFormState,
} from '@/components/admin/registration/OnboardingFormBuilder';
import AdmissionFormBuilder, {
  type AdmissionFormState,
} from '@/components/admin/registration/AdmissionFormBuilder';
import { QuerySkeleton } from '@/components/shared/AsyncState';
import { apiFetch } from '@/lib/api-client';
import { useSessionGate } from '@/lib/use-session-gate';
import type { ApiRegistrationForm } from '@/types/api';
import {
  DEFAULT_ONBOARDING_CONFIGURATION,
  DEFAULT_ONBOARDING_FIELDS,
  DEFAULT_REGISTRATION_CONFIGURATION,
  mergeRegistrationConfiguration,
} from '@/lib/registration-config';
import type { OnboardingFieldConfig } from '@/lib/registration-config';

type LoadState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | { phase: 'ready'; form: ApiRegistrationForm };

/** Converts an ISO timestamp to the `YYYY-MM-DDTHH:mm` value datetime-local inputs expect. */
function toDatetimeLocal(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function buildOnboardingInitialData(form: ApiRegistrationForm): Partial<OnboardingFormState> {
  const onboarding = form.onboardingConfiguration ?? undefined;
  const savedFields = onboarding?.fields as Record<string, OnboardingFieldConfig> | undefined;

  function mergeObField(
    key: keyof typeof DEFAULT_ONBOARDING_FIELDS,
  ): OnboardingFieldConfig {
    const def = DEFAULT_ONBOARDING_FIELDS[key];
    const saved = savedFields?.[key];
    if (!saved) return { ...def };
    return {
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : def.enabled,
      label: saved.label || def.label,
      placeholder: saved.placeholder ?? def.placeholder,
      hint: saved.hint ?? def.hint,
    };
  }

  return {
    title: form.title,
    welcomeMessage: onboarding?.welcomeMessage ?? DEFAULT_ONBOARDING_CONFIGURATION.welcomeMessage,
    instructions:
      onboarding?.instructions ?? form.instructions ?? DEFAULT_ONBOARDING_CONFIGURATION.instructions,
    showPhoneField: onboarding?.showPhoneField ?? DEFAULT_ONBOARDING_CONFIGURATION.showPhoneField,
    showStudentIdField:
      onboarding?.showStudentIdField ?? DEFAULT_ONBOARDING_CONFIGURATION.showStudentIdField,
    studentIdLabel: onboarding?.studentIdLabel ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdLabel,
    studentIdPlaceholder:
      onboarding?.studentIdPlaceholder ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdPlaceholder,
    studentIdHint: onboarding?.studentIdHint ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdHint,
    fieldSettings: {
      fullName: mergeObField('fullName'),
      email: mergeObField('email'),
      phone: mergeObField('phone'),
      batch: mergeObField('batch'),
      timeZone: mergeObField('timeZone'),
      studentId: mergeObField('studentId'),
    },
    selectedBatchIds: form.batches.map((batch) => batch.id),
    opensAt: toDatetimeLocal(form.opensAt),
    closesAt: toDatetimeLocal(form.closesAt),
  };
}

function buildAdmissionInitialData(form: ApiRegistrationForm): Partial<AdmissionFormState> {
  const config = mergeRegistrationConfiguration(form.configuration);
  const defaults = DEFAULT_REGISTRATION_CONFIGURATION.fields;
  const fieldSettings = {} as AdmissionFormState['fieldSettings'];
  (Object.keys(defaults) as (keyof typeof defaults)[]).forEach((key) => {
    const field = config.fields[key] ?? defaults[key];
    fieldSettings[key] = {
      enabled: true,
      label: field.label,
      placeholder: field.placeholder,
      required: key === 'fullName' || key === 'email' ? true : field.required,
    };
  });
  return {
    title: form.title,
    batchId: form.batches[0]?.id ?? '',
    description: form.description ?? '',
    applicationInstructions: form.instructions ?? '',
    supervisionOverride: config.supervisionFallback,
    fieldSettings,
    commitmentsEnabled: config.commitmentsEnabled,
    commitmentsTitle: config.commitmentsTitle,
    commitmentsCheckbox: config.commitmentsCheckbox,
    privacyEnabled: config.privacyEnabled,
    privacyTitle: config.privacyTitle,
    privacyText: config.privacyText,
    privacyCheckbox: config.privacyCheckbox,
    minimumAge: config.minimumAge,
    maximumAge: config.maximumAge,
    timeZoneOptions: config.timeZoneOptions,
    recitalOptions: config.recitalOptions,
    opensAt: toDatetimeLocal(form.opensAt),
    closesAt: toDatetimeLocal(form.closesAt),
  };
}

function BackToRegistrationForms() {
  return (
    <Link
      href="/admin/registration-forms"
      className="inline-flex items-center gap-1.5 text-sm text-[#525D56] hover:text-[#173D35]"
    >
      <ArrowLeft className="h-4 w-4" />
      Registration Forms
    </Link>
  );
}

export default function EditRegistrationFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const sessionReady = useSessionGate();

  const [state, setState] = useState<LoadState>({ phase: 'loading' });

  useEffect(() => {
    if (!sessionReady) return;
    let cancelled = false;
    apiFetch<ApiRegistrationForm>(`/api/admin/registration-forms/${id}`)
      .then((form) => {
        if (!cancelled) setState({ phase: 'ready', form });
      })
      .catch(() => {
        if (!cancelled) setState({ phase: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [id, sessionReady]);

  return (
    <div className="min-h-screen bg-[#F7F5ED] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <BackToRegistrationForms />

        {state.phase === 'loading' && (
          <>
            <h1 className="text-2xl font-bold text-[#173D35]">Edit Registration Form</h1>
            <QuerySkeleton text="Loading registration form…" variant="form" />
          </>
        )}

        {state.phase === 'error' && (
          <>
            <h1 className="text-2xl font-bold text-[#173D35]">Edit Registration Form</h1>
            <div
              className="rounded-xl border border-[#F0C7C3] bg-[#FDF3F2] px-5 py-4 text-sm text-[#B42318]"
              role="alert"
            >
              Failed to load form.
            </div>
          </>
        )}

        {state.phase === 'ready' && state.form.formType !== 'existing_student_onboarding' && state.form.formType !== 'new_admission' && (
          <>
            <h1 className="text-2xl font-bold text-[#173D35]">Edit: {state.form.title}</h1>
            <div
              className="rounded-xl border border-[#F0C7C3] bg-[#FDF3F2] px-5 py-4 text-sm text-[#B42318]"
              role="alert"
            >
              This form has an unsupported type and cannot be edited here.
            </div>
          </>
        )}

        {state.phase === 'ready' && state.form.formType === 'existing_student_onboarding' && (
          <>
            <h1 className="text-2xl font-bold text-[#173D35]">Edit: {state.form.title}</h1>
            <OnboardingFormBuilder
              mode="edit"
              formId={state.form.id}
              initialData={buildOnboardingInitialData(state.form)}
              onSuccess={() => router.push('/admin/registration-forms')}
            />
          </>
        )}

        {state.phase === 'ready' && state.form.formType === 'new_admission' && (
          <>
            <h1 className="text-2xl font-bold text-[#173D35]">Edit: {state.form.title}</h1>
            <AdmissionFormBuilder
              mode="edit"
              formId={state.form.id}
              initialData={buildAdmissionInitialData(state.form)}
              onSuccess={() => router.push('/admin/registration-forms')}
            />
          </>
        )}
      </div>
    </div>
  );
}
