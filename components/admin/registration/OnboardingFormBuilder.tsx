'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import {
  DEFAULT_ONBOARDING_CONFIGURATION,
  DEFAULT_ONBOARDING_FIELDS,
} from '@/lib/registration-config';
import type { OnboardingFormConfiguration, OnboardingFieldConfig } from '@/lib/registration-config';
import { StepIndicator } from './StepIndicator';
import { FormPreview } from './FormPreview';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminRegistrationFormsMutations } from '@/hooks/admin/useAdminRegistrationForms';

// ── Types ─────────────────────────────────────────────────────────────────────

type OnboardingFieldKey = keyof NonNullable<OnboardingFormConfiguration['fields']>;

export type OnboardingFormState = {
  title: string;
  welcomeMessage: string;
  instructions: string;
  showPhoneField: boolean;
  showStudentIdField: boolean;
  studentIdLabel: string;
  studentIdPlaceholder: string;
  studentIdHint: string;
  fieldSettings: Record<OnboardingFieldKey, OnboardingFieldConfig>;
  selectedBatchIds: string[];
  opensAt: string;
  closesAt: string;
};

const LOCKED_OB_KEYS: OnboardingFieldKey[] = ['fullName', 'email', 'batch'];

function buildDefaultObFieldSettings(): OnboardingFormState['fieldSettings'] {
  return {
    fullName: { ...DEFAULT_ONBOARDING_FIELDS.fullName },
    email: { ...DEFAULT_ONBOARDING_FIELDS.email },
    phone: { ...DEFAULT_ONBOARDING_FIELDS.phone },
    batch: { ...DEFAULT_ONBOARDING_FIELDS.batch },
    timeZone: { ...DEFAULT_ONBOARDING_FIELDS.timeZone },
    studentId: { ...DEFAULT_ONBOARDING_FIELDS.studentId },
  };
}

export interface OnboardingFormBuilderProps {
  mode: 'create' | 'edit';
  initialData?: Partial<OnboardingFormState>;
  formId?: string;
  onSuccess?: (formId: string, slug: string) => void;
}

const DEFAULT_STATE: OnboardingFormState = {
  title: '',
  welcomeMessage: DEFAULT_ONBOARDING_CONFIGURATION.welcomeMessage,
  instructions: DEFAULT_ONBOARDING_CONFIGURATION.instructions,
  showPhoneField: true,
  showStudentIdField: false,
  studentIdLabel: DEFAULT_ONBOARDING_CONFIGURATION.studentIdLabel,
  studentIdPlaceholder: DEFAULT_ONBOARDING_CONFIGURATION.studentIdPlaceholder,
  studentIdHint: DEFAULT_ONBOARDING_CONFIGURATION.studentIdHint,
  fieldSettings: buildDefaultObFieldSettings(),
  selectedBatchIds: [],
  opensAt: '',
  closesAt: '',
};

const STEPS = ['Basic Info', 'Eligible Batches', 'Preview & Publish'];

// ── Shared input primitives ───────────────────────────────────────────────────

function Label({ htmlFor, children, required }: { htmlFor: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-[#202923] mb-1.5">
      {children}
      {required && <span className="text-[#B42318] ml-1" aria-hidden="true">*</span>}
    </label>
  );
}

function TextInput({
  id,
  value,
  onChange,
  placeholder,
  error,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
}) {
  return (
    <div>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={[
          'w-full h-11 rounded-lg border px-3.5 text-sm text-[#202923] placeholder:text-[#737B75]/70',
          'focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]',
          error ? 'border-[#B42318] bg-[#FFF5F5]' : 'border-[#D4D8CE] bg-white',
        ].join(' ')}
      />
      {error && <p className="mt-1 text-xs text-[#B42318]">{error}</p>}
    </div>
  );
}

function Textarea({
  id,
  value,
  onChange,
  placeholder,
  rows = 4,
  error,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  error?: string;
}) {
  return (
    <div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={[
          'w-full rounded-lg border px-3.5 py-3 text-sm text-[#202923] placeholder:text-[#737B75]/70 resize-y',
          'focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]',
          error ? 'border-[#B42318] bg-[#FFF5F5]' : 'border-[#D4D8CE] bg-white',
        ].join(' ')}
      />
      {error && <p className="mt-1 text-xs text-[#B42318]">{error}</p>}
    </div>
  );
}

function Checkbox({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-2.5 cursor-pointer select-none">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer"
      />
      <span className="text-sm text-[#202923]">{label}</span>
    </label>
  );
}

function FieldRow({ label, htmlFor, required, children, hint }: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} required={required}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-[#737B75]">{hint}</p>}
    </div>
  );
}

// ── Step 1: Basic Info ────────────────────────────────────────────────────────

function Step1BasicInfo({
  state,
  errors,
  onChange,
}: {
  state: OnboardingFormState;
  errors: Partial<Record<keyof OnboardingFormState, string>>;
  onChange: <K extends keyof OnboardingFormState>(key: K, value: OnboardingFormState[K]) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Basic Information</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Set the form title and what students will see when they open the onboarding page.
        </p>
      </div>

      <FieldRow label="Form Title" htmlFor="title" required hint="Choose a clear title so students know what this form is for.">
        <TextInput
          id="title"
          value={state.title}
          onChange={(v) => onChange('title', v)}
          placeholder="e.g. Existing Student Onboarding — January 2027"
          error={errors.title}
        />
      </FieldRow>

      <FieldRow label="Welcome Message" htmlFor="welcomeMessage" required hint="Shown at the top of the public form. Keep it friendly and welcoming.">
        <Textarea
          id="welcomeMessage"
          value={state.welcomeMessage}
          onChange={(v) => onChange('welcomeMessage', v)}
          placeholder="A short welcome message for students…"
          rows={3}
          error={errors.welcomeMessage}
        />
      </FieldRow>

      <FieldRow label="Instructions" htmlFor="instructions" required hint="Explain what students need to do and what information they should have ready.">
        <Textarea
          id="instructions"
          value={state.instructions}
          onChange={(v) => onChange('instructions', v)}
          placeholder="Step-by-step instructions for completing this form…"
          rows={4}
          error={errors.instructions}
        />
      </FieldRow>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#202923]">Form Fields</h3>
        <p className="text-xs text-[#737B75]">Turn fields on or off and edit their labels. Full Name, Email, and Batch are always enabled.</p>
        <div className="overflow-x-auto rounded-xl border border-[#E7E9E3]">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F7F5ED] border-b border-[#E7E9E3]">
                <th className="py-2.5 pl-3 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide w-10">On</th>
                <th className="py-2.5 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide">Field</th>
                <th className="py-2.5 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide">Label</th>
                <th className="py-2.5 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide">Placeholder</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-[#F4F3EE]">
              {(Object.keys(state.fieldSettings) as OnboardingFieldKey[]).map((key) => {
                const setting = state.fieldSettings[key];
                const locked = LOCKED_OB_KEYS.includes(key);
                const fieldNames: Record<OnboardingFieldKey, string> = {
                  fullName: 'Full Name', email: 'Email', phone: 'Phone', batch: 'Batch', timeZone: 'Time Zone', studentId: 'Student ID',
                };
                return (
                  <tr key={key} className="border-b border-[#E7E9E3] last:border-0">
                    <td className="py-2.5 pl-3 pr-3 w-10">
                      <input
                        type="checkbox"
                        checked={setting.enabled}
                        disabled={locked}
                        onChange={(e) => onChange('fieldSettings', { ...state.fieldSettings, [key]: { ...setting, enabled: e.target.checked } })}
                        className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer disabled:cursor-not-allowed"
                        title={locked ? 'This field is always enabled' : undefined}
                      />
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#737B75] w-24">{fieldNames[key]}</td>
                    <td className="py-2.5 pr-3">
                      <input
                        type="text"
                        value={setting.label}
                        disabled={!setting.enabled}
                        onChange={(e) => onChange('fieldSettings', { ...state.fieldSettings, [key]: { ...setting, label: e.target.value } })}
                        className={[
                          'w-full h-9 rounded-md border px-2.5 text-xs text-[#202923]',
                          'focus:outline-none focus:ring-1 focus:ring-[#173D35]/30',
                          'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[#F4F3EE]',
                          'border-[#D4D8CE] bg-white',
                        ].join(' ')}
                      />
                    </td>
                    <td className="py-2.5 pr-3">
                      <input
                        type="text"
                        value={setting.placeholder ?? ''}
                        disabled={!setting.enabled}
                        placeholder="—"
                        onChange={(e) => onChange('fieldSettings', { ...state.fieldSettings, [key]: { ...setting, placeholder: e.target.value } })}
                        className={[
                          'w-full h-9 rounded-md border px-2.5 text-xs text-[#202923] placeholder:text-[#737B75]/60',
                          'focus:outline-none focus:ring-1 focus:ring-[#173D35]/30',
                          'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[#F4F3EE]',
                          'border-[#D4D8CE] bg-white',
                        ].join(' ')}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Step 2: Eligible Batches ──────────────────────────────────────────────────

function Step2EligibleBatches({
  state,
  errors,
  onChange,
}: {
  state: OnboardingFormState;
  errors: Partial<Record<keyof OnboardingFormState, string>>;
  onChange: <K extends keyof OnboardingFormState>(key: K, value: OnboardingFormState[K]) => void;
}) {
  const { data: batches, isLoading, isError } = useAdminBatches();

  function toggleBatch(id: string) {
    const current = state.selectedBatchIds;
    if (current.includes(id)) {
      onChange('selectedBatchIds', current.filter((b) => b !== id));
    } else {
      onChange('selectedBatchIds', [...current, id]);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Which batches can students select?</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Select the batches that existing students can choose when registering. Completed and archived batches cannot be selected.
        </p>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-[#737B75] py-4">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading batches…
        </div>
      )}

      {isError && (
        <div className="rounded-lg border border-[#F4A05A]/40 bg-[#FFF8F0] px-4 py-3 text-sm text-[#8A4A00]">
          Could not load batches. Please refresh the page and try again.
        </div>
      )}

      {!isLoading && !isError && batches && (
        <div className="rounded-xl border border-[#E7E9E3] bg-white divide-y divide-[#E7E9E3] overflow-hidden">
          {batches.length === 0 ? (
            <p className="px-4 py-4 text-sm text-[#737B75]">No batches found.</p>
          ) : (
            batches.map((batch) => {
              const isSelectable = batch.status === 'active' || batch.status === 'enrolling';
              const isChecked = state.selectedBatchIds.includes(batch.id);
              const statusLabel = batch.status === 'completed' ? '(Completed)' : batch.status === 'archived' ? '(Archived)' : '';
              return (
                <label
                  key={batch.id}
                  className={[
                    'flex items-center gap-3 px-4 py-3',
                    isSelectable ? 'cursor-pointer hover:bg-[#F7F5ED]' : 'opacity-50 cursor-not-allowed',
                  ].join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={!isSelectable}
                    onChange={() => isSelectable && toggleBatch(batch.id)}
                    className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer disabled:cursor-not-allowed"
                  />
                  <span className="text-sm text-[#202923]">
                    <span className="font-semibold">{batch.code}</span>
                    {' — '}
                    {batch.name}
                    {statusLabel && (
                      <span className="ml-1.5 text-xs text-[#737B75]">{statusLabel}</span>
                    )}
                  </span>
                  {(batch.status === 'active' || batch.status === 'enrolling') && (
                    <span className="ml-auto text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534]">
                      {batch.status === 'enrolling' ? 'Enrolling' : 'Active'}
                    </span>
                  )}
                </label>
              );
            })
          )}
        </div>
      )}

      {errors.selectedBatchIds && (
        <p className="text-xs text-[#B42318]">{errors.selectedBatchIds}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldRow label="Form opens at" htmlFor="opensAt" hint="Leave blank to open immediately upon publishing.">
          <input
            id="opensAt"
            type="datetime-local"
            value={state.opensAt}
            onChange={(e) => onChange('opensAt', e.target.value)}
            className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
          />
        </FieldRow>
        <FieldRow label="Form closes at" htmlFor="closesAt" hint="Leave blank for no closing date.">
          <input
            id="closesAt"
            type="datetime-local"
            value={state.closesAt}
            onChange={(e) => onChange('closesAt', e.target.value)}
            className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
          />
        </FieldRow>
      </div>
    </div>
  );
}

// ── Step 3: Preview & Publish ─────────────────────────────────────────────────

function Step3PreviewPublish({
  state,
  mode,
  onSaveDraft,
  onPublish,
  isSaving,
  isPublishing,
  submitError,
  savedResult,
}: {
  state: OnboardingFormState;
  mode: 'create' | 'edit';
  onSaveDraft: () => void;
  onPublish: () => void;
  isSaving: boolean;
  isPublishing: boolean;
  submitError: string | null;
  savedResult: { formId: string; slug: string; status: 'draft' | 'published' } | null;
}) {
  const { data: batches } = useAdminBatches();
  const [copied, setCopied] = useState(false);

  const selectedBatchNames = batches
    ? state.selectedBatchIds
        .map((id) => batches.find((b) => b.id === id))
        .filter(Boolean)
        .map((b) => `${b!.code} — ${b!.name}`)
    : [];

  const onboardingConfig: OnboardingFormConfiguration = {
      welcomeMessage: state.welcomeMessage,
      instructions: state.instructions,
      showPhoneField: state.fieldSettings.phone.enabled,
      showStudentIdField: state.fieldSettings.studentId.enabled,
      studentIdLabel: state.fieldSettings.studentId.label,
      studentIdPlaceholder: state.fieldSettings.studentId.placeholder ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdPlaceholder,
      studentIdHint: state.fieldSettings.studentId.hint ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdHint,
      fields: state.fieldSettings,
    };

  const publicUrl = savedResult
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/register/${savedResult.slug}`
    : null;

  async function handleCopy() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write failed silently
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Preview & Publish</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Review the form as students will see it, then save as draft or publish.
        </p>
      </div>

      {/* Success banners */}
      {savedResult?.status === 'published' && publicUrl && (
        <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] px-5 py-4 space-y-3">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-[#16A34A]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-semibold text-[#15803D]">Form published!</p>
          </div>
          <p className="text-xs text-[#166534] font-mono break-all">{publicUrl}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-white text-xs font-medium hover:bg-[#12312A]"
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center h-8 px-3 rounded-lg border border-[#173D35] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED]"
            >
              View Public Form
            </a>
            <Link
              href="/admin/registration-forms"
              className="inline-flex items-center h-8 px-3 rounded-lg border border-[#D4D8CE] text-[#525D56] text-xs font-medium hover:bg-[#F7F5ED]"
            >
              Back to Registration Forms
            </Link>
          </div>
        </div>
      )}

      {savedResult?.status === 'draft' && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-5 py-4 space-y-2">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-sm font-semibold text-[#1D4ED8]">Draft saved.</p>
          </div>
          <Link
            href="/admin/registration-forms"
            className="inline-flex items-center h-8 px-3 rounded-lg border border-[#BFDBFE] text-[#1D4ED8] text-xs font-medium hover:bg-[#DBEAFE]"
          >
            Back to Registration Forms
          </Link>
        </div>
      )}

      {submitError && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FFF5F5] px-4 py-3 text-sm text-[#B42318]">
          {submitError}
        </div>
      )}

      {/* Form preview */}
      <FormPreview
        formType="existing_student_onboarding"
        title={state.title || 'Form Title'}
        welcomeMessage={state.welcomeMessage}
        instructions={state.instructions}
        batchNames={selectedBatchNames}
        onboardingConfig={onboardingConfig}
      />

      {/* Action buttons */}
      {!savedResult && (
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSaving || isPublishing}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg border border-[#D4D8CE] bg-white text-sm font-medium text-[#202923] hover:bg-[#F7F5ED] disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'edit' ? 'Save Changes' : 'Save as Draft'}
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={isSaving || isPublishing}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#173D35] text-sm font-medium text-white hover:bg-[#12312A] disabled:opacity-50"
          >
            {isPublishing && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish Form
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function OnboardingFormBuilder({
  mode,
  initialData,
  formId,
  onSuccess,
}: OnboardingFormBuilderProps) {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<OnboardingFormState>({
    ...DEFAULT_STATE,
    ...initialData,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof OnboardingFormState, string>>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    formId: string;
    slug: string;
    status: 'draft' | 'published';
  } | null>(null);

  const { create, update, publish } = useAdminRegistrationFormsMutations();

  // Unsaved changes guard
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  function onChange<K extends keyof OnboardingFormState>(key: K, value: OnboardingFormState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    if (errors[key]) {
      setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
    }
  }

  function validateStep(targetStep: number): boolean {
    const newErrors: Partial<Record<keyof OnboardingFormState, string>> = {};
    if (targetStep > 0) {
      if (!state.title.trim()) newErrors.title = 'Form title is required.';
      if (!state.welcomeMessage.trim()) newErrors.welcomeMessage = 'Welcome message is required.';
      if (!state.instructions.trim()) newErrors.instructions = 'Instructions are required.';
    }
    if (targetStep > 1) {
      if (state.selectedBatchIds.length === 0) {
        newErrors.selectedBatchIds = 'Select at least one batch.';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleNext() {
    if (!validateStep(step + 1)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function handlePrev() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function buildPayload() {
    const fs = state.fieldSettings;
    const onboardingConfig: OnboardingFormConfiguration = {
      welcomeMessage: state.welcomeMessage,
      instructions: state.instructions,
      showPhoneField: fs.phone.enabled,
      showStudentIdField: fs.studentId.enabled,
      studentIdLabel: fs.studentId.label,
      studentIdPlaceholder: fs.studentId.placeholder ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdPlaceholder,
      studentIdHint: fs.studentId.hint ?? DEFAULT_ONBOARDING_CONFIGURATION.studentIdHint,
      fields: state.fieldSettings,
    };
    return {
      title: state.title.trim(),
      formType: 'existing_student_onboarding' as const,
      instructions: state.instructions.trim(),
      batchIds: state.selectedBatchIds,
      opensAt: state.opensAt || undefined,
      closesAt: state.closesAt || undefined,
      onboardingConfiguration: onboardingConfig,
    };
  }

  async function handleSaveDraft() {
    if (!validateStep(2)) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      if (mode === 'edit' && formId) {
        const result = await update.mutateAsync({ id: formId, ...buildPayload() });
        setIsDirty(false);
        setSavedResult({ formId: result.id, slug: result.slug, status: 'draft' });
        onSuccess?.(result.id, result.slug);
      } else {
        const result = await create.mutateAsync(buildPayload());
        setIsDirty(false);
        setSavedResult({ formId: result.id, slug: result.slug, status: 'draft' });
        onSuccess?.(result.id, result.slug);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save draft. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePublish() {
    if (!validateStep(2)) return;
    setIsPublishing(true);
    setSubmitError(null);
    try {
      let targetId: string;
      let targetSlug: string;
      if (mode === 'edit' && formId) {
        const result = await update.mutateAsync({ id: formId, ...buildPayload() });
        targetId = result.id;
        targetSlug = result.slug;
      } else {
        const result = await create.mutateAsync(buildPayload());
        targetId = result.id;
        targetSlug = result.slug;
      }
      await publish.mutateAsync(targetId);
      setIsDirty(false);
      setSavedResult({ formId: targetId, slug: targetSlug, status: 'published' });
      onSuccess?.(targetId, targetSlug);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to publish form. Please try again.');
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/admin/registration-forms"
          className="inline-flex items-center gap-1.5 text-sm text-[#525D56] hover:text-[#173D35]"
          onClick={(e) => {
            if (isDirty && !confirm('You have unsaved changes. Leave without saving?')) {
              e.preventDefault();
            }
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Registration Forms
        </Link>
      </div>

      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#173D35]">
          {mode === 'edit' ? 'Edit Onboarding Form' : 'Create Existing Student Onboarding Form'}
        </h1>
        <p className="mt-1 text-sm text-[#525D56]">
          Allow existing Sabeelun Najaah students to register on the platform and connect their account to their batch.
        </p>
      </div>

      {/* Step indicator */}
      <StepIndicator steps={STEPS} currentStep={step} />

      {/* Step card */}
      <div className="bg-white rounded-xl border border-[#E7E9E3] shadow-sm px-6 py-7">
        {step === 0 && (
          <Step1BasicInfo state={state} errors={errors} onChange={onChange} />
        )}
        {step === 1 && (
          <Step2EligibleBatches state={state} errors={errors} onChange={onChange} />
        )}
        {step === 2 && (
          <Step3PreviewPublish
            state={state}
            mode={mode}
            onSaveDraft={handleSaveDraft}
            onPublish={handlePublish}
            isSaving={isSaving}
            isPublishing={isPublishing}
            submitError={submitError}
            savedResult={savedResult}
          />
        )}
      </div>

      {/* Previous / Next nav */}
      {!savedResult && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-[#D4D8CE] text-sm font-medium text-[#525D56] hover:bg-[#F7F5ED] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>
          {step < STEPS.length - 1 && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-lg bg-[#173D35] text-sm font-medium text-white hover:bg-[#12312A]"
            >
              Next
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
