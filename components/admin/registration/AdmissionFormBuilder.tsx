'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_REGISTRATION_CONFIGURATION,
  type RegistrationFormConfiguration,
  type RegistrationFieldConfig,
  type RegistrationRecitalOption,
  type RegistrationChoiceOption,
} from '@/lib/registration-config';
import { StepIndicator } from './StepIndicator';
import { FormPreview } from './FormPreview';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminRegistrationFormsMutations } from '@/hooks/admin/useAdminRegistrationForms';
import type { ApiBatch } from '@/types/api';

// ── Types ─────────────────────────────────────────────────────────────────────

type FieldKey = keyof RegistrationFormConfiguration['fields'];

export type AdmissionFormState = {
  // Step 1
  title: string;
  batchId: string;
  description: string;
  // Step 2
  welcomeMessage: string;
  applicationInstructions: string;
  programOverview: string;
  supervisionOverride: string;
  // Step 3 — mirrors DEFAULT fields with enabled flag
  fieldSettings: Record<FieldKey, { enabled: boolean } & RegistrationFieldConfig>;
  // Step 3 — privacy & commitments
  commitmentsEnabled: boolean;
  commitmentsTitle: string;
  commitmentsCheckbox: string;
  privacyEnabled: boolean;
  privacyTitle: string;
  privacyText: string;
  privacyCheckbox: string;
  // Step 4
  minimumAge: number;
  maximumAge: number;
  opensAt: string;
  closesAt: string;
  timeZoneOptions: RegistrationChoiceOption[];
  recitalOptions: RegistrationRecitalOption[];
};

export interface AdmissionFormBuilderProps {
  mode: 'create' | 'edit';
  initialBatchId?: string;
  initialData?: Partial<AdmissionFormState>;
  formId?: string;
  onSuccess?: (formId: string, slug: string) => void;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STEPS = ['Basic Info', 'Welcome', 'Fields', 'Settings', 'Preview & Publish'];

const PERSONAL_DETAIL_KEYS: FieldKey[] = ['fullName', 'email', 'phone', 'gender', 'country', 'age'];
const STUDY_READINESS_KEYS: FieldKey[] = [
  'nationality',
  'timeZone',
  'batch',
  'recitalGroup',
  'arabicReadingLevel',
  'weeklyCommitment',
  'motivation',
  'priorMutoonExperience',
];
const LOCKED_REQUIRED_KEYS: FieldKey[] = ['fullName', 'email'];

function buildDefaultFieldSettings(): AdmissionFormState['fieldSettings'] {
  const result = {} as AdmissionFormState['fieldSettings'];
  const src = DEFAULT_REGISTRATION_CONFIGURATION.fields;
  (Object.keys(src) as FieldKey[]).forEach((key) => {
    result[key] = { enabled: true, ...src[key] };
  });
  return result;
}

const DEFAULT_STATE: AdmissionFormState = {
  title: '',
  batchId: '',
  description: '',
  welcomeMessage: '',
  applicationInstructions: '',
  programOverview: '',
  supervisionOverride: '',
  fieldSettings: buildDefaultFieldSettings(),
  commitmentsEnabled: true,
  commitmentsTitle: DEFAULT_REGISTRATION_CONFIGURATION.commitmentsTitle,
  commitmentsCheckbox: DEFAULT_REGISTRATION_CONFIGURATION.commitmentsCheckbox,
  privacyEnabled: true,
  privacyTitle: DEFAULT_REGISTRATION_CONFIGURATION.privacyTitle,
  privacyText: DEFAULT_REGISTRATION_CONFIGURATION.privacyText,
  privacyCheckbox: DEFAULT_REGISTRATION_CONFIGURATION.privacyCheckbox,
  minimumAge: DEFAULT_REGISTRATION_CONFIGURATION.minimumAge,
  maximumAge: DEFAULT_REGISTRATION_CONFIGURATION.maximumAge,
  opensAt: '',
  closesAt: '',
  timeZoneOptions: DEFAULT_REGISTRATION_CONFIGURATION.timeZoneOptions,
  recitalOptions: DEFAULT_REGISTRATION_CONFIGURATION.recitalOptions,
};

// ── Shared input primitives ───────────────────────────────────────────────────

function Label({
  htmlFor,
  children,
  required,
}: {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-[#202923] mb-1.5">
      {children}
      {required && (
        <span className="text-[#B42318] ml-1" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

function TextInput({
  id,
  value,
  onChange,
  placeholder,
  error,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={[
          'w-full h-11 rounded-lg border px-3.5 text-sm text-[#202923] placeholder:text-[#737B75]/70',
          'focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]',
          'disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-[#F4F3EE]',
          error ? 'border-[#B42318] bg-[#FFF5F5]' : 'border-[#D4D8CE] bg-white',
        ].join(' ')}
      />
      {error && <p className="mt-1 text-xs text-[#B42318]">{error}</p>}
    </div>
  );
}

function TextareaInput({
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

function FieldRow({
  label,
  htmlFor,
  required,
  children,
  hint,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-[#737B75]">{hint}</p>}
    </div>
  );
}

// ── Step 1: Basic Information ─────────────────────────────────────────────────

function Step1BasicInfo({
  state,
  errors,
  onChange,
  batches,
  batchesLoading,
}: {
  state: AdmissionFormState;
  errors: Partial<Record<string, string>>;
  onChange: <K extends keyof AdmissionFormState>(key: K, value: AdmissionFormState[K]) => void;
  batches: ApiBatch[];
  batchesLoading: boolean;
}) {
  const selectedBatch = batches.find((b) => b.id === state.batchId);

  // Auto-suggest title when batch is selected and title is empty or was auto-generated
  function handleBatchChange(id: string) {
    onChange('batchId', id);
    const batch = batches.find((b) => b.id === id);
    if (batch) {
      const suggested = `Admission Form — ${batch.name}`;
      if (!state.title.trim() || state.title.startsWith('Admission Form — ')) {
        onChange('title', suggested);
      }
    }
  }

  const eligibleBatches = batches.filter(
    (b) => b.status === 'active' || b.status === 'enrolling',
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Basic Information</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Name this form and associate it with the batch you are opening admissions for.
        </p>
      </div>

      {/* Batch banner if initialBatchId was provided and found */}
      {selectedBatch && (
        <div className="rounded-lg border border-[#C2DFD2] bg-[#EFF7F3] px-4 py-3 text-sm text-[#1E6B4B]">
          Creating admission form for:{' '}
          <span className="font-semibold">
            {selectedBatch.code} — {selectedBatch.name}
          </span>
        </div>
      )}

      <FieldRow
        label="Associated Batch"
        htmlFor="af-batch"
        required
        hint="Only active or enrolling batches can accept new admissions."
      >
        {batchesLoading ? (
          <div className="flex items-center gap-2 text-sm text-[#737B75] h-11">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading batches…
          </div>
        ) : (
          <select
            id="af-batch"
            value={state.batchId}
            onChange={(e) => handleBatchChange(e.target.value)}
            className={[
              'w-full h-11 rounded-lg border px-3.5 text-sm text-[#202923]',
              'focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]',
              errors.batchId ? 'border-[#B42318] bg-[#FFF5F5]' : 'border-[#D4D8CE] bg-white',
            ].join(' ')}
          >
            <option value="">Select a batch…</option>
            {eligibleBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        )}
        {errors.batchId && <p className="mt-1 text-xs text-[#B42318]">{errors.batchId}</p>}
      </FieldRow>

      <FieldRow
        label="Form Title"
        htmlFor="af-title"
        required
        hint="Choose a clear title so applicants know what this form is for."
      >
        <TextInput
          id="af-title"
          value={state.title}
          onChange={(v) => onChange('title', v)}
          placeholder="e.g. Admission Form — Batch 9"
          error={errors.title}
        />
      </FieldRow>

      <FieldRow label="Description (optional)" htmlFor="af-description">
        <TextareaInput
          id="af-description"
          value={state.description}
          onChange={(v) => onChange('description', v)}
          placeholder="A short description shown on the public application page…"
          rows={3}
        />
      </FieldRow>
    </div>
  );
}

// ── Step 2: Welcome & Instructions ───────────────────────────────────────────

function Step2Welcome({
  state,
  errors,
  onChange,
  batchName,
}: {
  state: AdmissionFormState;
  errors: Partial<Record<string, string>>;
  onChange: <K extends keyof AdmissionFormState>(key: K, value: AdmissionFormState[K]) => void;
  batchName: string;
}) {
  const defaultWelcome = batchName
    ? `As-salamu alaykum! We are pleased to open applications for ${batchName}.`
    : "As-salamu alaykum! We are pleased to open applications for this batch.";

  // Auto-fill welcome message when it's empty and batchName is now known
  useEffect(() => {
    if (!state.welcomeMessage && batchName) {
      onChange('welcomeMessage', defaultWelcome);
    }
    // Only run when batchName first becomes available
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchName]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Welcome & Instructions</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Write what applicants will see at the top of the public application page.
        </p>
      </div>

      <FieldRow
        label="Public Welcome Message"
        htmlFor="af-welcome"
        hint="Shown at the top of the application. Keep it welcoming and brief."
      >
        <TextareaInput
          id="af-welcome"
          value={state.welcomeMessage}
          onChange={(v) => onChange('welcomeMessage', v)}
          placeholder={defaultWelcome}
          rows={3}
          error={errors.welcomeMessage}
        />
      </FieldRow>

      <FieldRow
        label="Application Instructions"
        htmlFor="af-instructions"
        hint="Explain how to complete the form and what applicants should prepare."
      >
        <TextareaInput
          id="af-instructions"
          value={state.applicationInstructions}
          onChange={(v) => onChange('applicationInstructions', v)}
          placeholder="Please complete all required fields carefully…"
          rows={4}
        />
      </FieldRow>

      <FieldRow
        label="Program Overview (optional)"
        htmlFor="af-overview"
        hint="A brief description of the program shown to prospective applicants."
      >
        <TextareaInput
          id="af-overview"
          value={state.programOverview}
          onChange={(v) => onChange('programOverview', v)}
          placeholder="Sabeelun Najaah is an online Qur'an memorization and Islamic studies program…"
          rows={4}
        />
      </FieldRow>

      <FieldRow
        label="Supervision Info Override (optional)"
        htmlFor="af-supervision"
        hint="If blank, the public form will display the default supervisor information from the batch record."
      >
        <TextInput
          id="af-supervision"
          value={state.supervisionOverride}
          onChange={(v) => onChange('supervisionOverride', v)}
          placeholder="e.g. Ustadha Umm Hudhayfah & Ustadha Umm Abdullah"
        />
      </FieldRow>
    </div>
  );
}

// ── Step 3: Application Fields ────────────────────────────────────────────────

function FieldRow3({
  fieldKey,
  setting,
  locked,
  onChange,
}: {
  fieldKey: FieldKey;
  setting: { enabled: boolean } & RegistrationFieldConfig;
  locked: boolean;
  onChange: (key: FieldKey, patch: Partial<{ enabled: boolean } & RegistrationFieldConfig>) => void;
}) {
  return (
    <tr className="border-b border-[#E7E9E3] last:border-0">
      {/* Enabled toggle */}
      <td className="py-2.5 pr-3 w-10">
        <input
          type="checkbox"
          checked={setting.enabled}
          disabled={locked}
          onChange={(e) => onChange(fieldKey, { enabled: e.target.checked })}
          className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer disabled:cursor-not-allowed"
          title={locked ? 'This field is always enabled' : undefined}
        />
      </td>
      {/* Label */}
      <td className="py-2.5 pr-3">
        <input
          type="text"
          value={setting.label}
          onChange={(e) => onChange(fieldKey, { label: e.target.value })}
          disabled={!setting.enabled}
          className={[
            'w-full h-9 rounded-md border px-2.5 text-xs text-[#202923]',
            'focus:outline-none focus:ring-1 focus:ring-[#173D35]/30',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[#F4F3EE]',
            'border-[#D4D8CE] bg-white',
          ].join(' ')}
        />
      </td>
      {/* Placeholder */}
      <td className="py-2.5 pr-3">
        <input
          type="text"
          value={setting.placeholder ?? ''}
          onChange={(e) => onChange(fieldKey, { placeholder: e.target.value })}
          disabled={!setting.enabled}
          placeholder="—"
          className={[
            'w-full h-9 rounded-md border px-2.5 text-xs text-[#202923] placeholder:text-[#737B75]/60',
            'focus:outline-none focus:ring-1 focus:ring-[#173D35]/30',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-[#F4F3EE]',
            'border-[#D4D8CE] bg-white',
          ].join(' ')}
        />
      </td>
      {/* Required */}
      <td className="py-2.5 w-20 text-center">
        {locked ? (
          <span className="text-[11px] text-[#737B75] italic">always</span>
        ) : (
          <input
            type="checkbox"
            checked={setting.required}
            disabled={!setting.enabled}
            onChange={(e) => onChange(fieldKey, { required: e.target.checked })}
            className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer disabled:cursor-not-allowed"
          />
        )}
      </td>
    </tr>
  );
}

function Step3Fields({
  state,
  onChange,
}: {
  state: AdmissionFormState;
  onChange: <K extends keyof AdmissionFormState>(key: K, value: AdmissionFormState[K]) => void;
}) {
  function handleFieldChange(
    key: FieldKey,
    patch: Partial<{ enabled: boolean } & RegistrationFieldConfig>,
  ) {
    onChange('fieldSettings', {
      ...state.fieldSettings,
      [key]: { ...state.fieldSettings[key], ...patch },
    });
  }

  function renderTable(keys: FieldKey[]) {
    return (
      <div className="overflow-x-auto rounded-xl border border-[#E7E9E3]">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#F7F5ED] border-b border-[#E7E9E3]">
              <th className="py-2.5 pl-3 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide w-10">
                On
              </th>
              <th className="py-2.5 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide">
                Label
              </th>
              <th className="py-2.5 pr-3 text-left text-[11px] font-semibold text-[#525D56] uppercase tracking-wide">
                Placeholder
              </th>
              <th className="py-2.5 pr-3 text-center text-[11px] font-semibold text-[#525D56] uppercase tracking-wide w-20">
                Required
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-[#F4F3EE] px-3">
            {keys.map((key) => (
              <FieldRow3
                key={key}
                fieldKey={key}
                setting={state.fieldSettings[key]}
                locked={LOCKED_REQUIRED_KEYS.includes(key)}
                onChange={handleFieldChange}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Configure Application Fields</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Turn fields on or off, edit their labels, and set which ones are required. Full Name and Email are always enabled and required.
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#202923]">Personal Details</h3>
        {renderTable(PERSONAL_DETAIL_KEYS)}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#202923]">Study Readiness</h3>
        {renderTable(STUDY_READINESS_KEYS)}
      </div>

      {/* Privacy & Commitments */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#202923]">Privacy &amp; Commitments</h3>
        <p className="text-xs text-[#737B75]">Enable or disable the commitments and privacy sections. When disabled, the section and its checkbox will not appear on the public form.</p>

        {/* Commitments section */}
        <div className={`rounded-xl border p-4 space-y-3 ${
          state.commitmentsEnabled ? 'border-[#E7E9E3] bg-white' : 'border-[#E7E9E3] bg-[#F4F3EE] opacity-70'
        }`}>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="commitments-enabled"
              checked={state.commitmentsEnabled}
              onChange={(e) => onChange('commitmentsEnabled', e.target.checked)}
              className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer"
            />
            <label htmlFor="commitments-enabled" className="text-sm font-semibold text-[#202923] cursor-pointer">
              Program Commitments Section
            </label>
            {!state.commitmentsEnabled && (
              <span className="ml-auto text-[11px] text-[#737B75] bg-[#E7E9E3] px-2 py-0.5 rounded-full">Disabled</span>
            )}
          </div>
          {state.commitmentsEnabled && (
            <div className="space-y-3 pl-7">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#525D56]">Section Title</label>
                <input
                  type="text"
                  value={state.commitmentsTitle}
                  onChange={(e) => onChange('commitmentsTitle', e.target.value)}
                  className="w-full h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#525D56]">Checkbox Label</label>
                <input
                  type="text"
                  value={state.commitmentsCheckbox}
                  onChange={(e) => onChange('commitmentsCheckbox', e.target.value)}
                  className="w-full h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
                />
              </div>
            </div>
          )}
        </div>

        {/* Privacy section */}
        <div className={`rounded-xl border p-4 space-y-3 ${
          state.privacyEnabled ? 'border-[#E7E9E3] bg-white' : 'border-[#E7E9E3] bg-[#F4F3EE] opacity-70'
        }`}>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="privacy-enabled"
              checked={state.privacyEnabled}
              onChange={(e) => onChange('privacyEnabled', e.target.checked)}
              className="h-4 w-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer"
            />
            <label htmlFor="privacy-enabled" className="text-sm font-semibold text-[#202923] cursor-pointer">
              Recording Privacy &amp; Amanah Section
            </label>
            {!state.privacyEnabled && (
              <span className="ml-auto text-[11px] text-[#737B75] bg-[#E7E9E3] px-2 py-0.5 rounded-full">Disabled</span>
            )}
          </div>
          {state.privacyEnabled && (
            <div className="space-y-3 pl-7">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#525D56]">Section Title</label>
                <input
                  type="text"
                  value={state.privacyTitle}
                  onChange={(e) => onChange('privacyTitle', e.target.value)}
                  className="w-full h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#525D56]">Privacy Text</label>
                <textarea
                  value={state.privacyText}
                  onChange={(e) => onChange('privacyText', e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-[#D4D8CE] bg-white px-2.5 py-2 text-xs text-[#202923] resize-y focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#525D56]">Checkbox Label</label>
                <input
                  type="text"
                  value={state.privacyCheckbox}
                  onChange={(e) => onChange('privacyCheckbox', e.target.value)}
                  className="w-full h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Step 4: Admission Settings ────────────────────────────────────────────────

function Step4Settings({
  state,
  errors,
  onChange,
}: {
  state: AdmissionFormState;
  errors: Partial<Record<string, string>>;
  onChange: <K extends keyof AdmissionFormState>(key: K, value: AdmissionFormState[K]) => void;
}) {
  // Time zone options — one per line
  const tzText = state.timeZoneOptions.map((o) => o.value).join('\n');

  function handleTzChange(raw: string) {
    const opts = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => ({ value: l, label: l }));
    onChange('timeZoneOptions', opts);
  }

  function addRecitalGroup() {
    onChange('recitalOptions', [
      ...state.recitalOptions,
      { value: `group_${state.recitalOptions.length + 1}`, label: '', schedule: '' },
    ]);
  }

  function removeRecitalGroup(index: number) {
    onChange(
      'recitalOptions',
      state.recitalOptions.filter((_, i) => i !== index),
    );
  }

  function updateRecitalGroup(
    index: number,
    field: 'label' | 'schedule' | 'value',
    value: string,
  ) {
    const updated = state.recitalOptions.map((opt, i) =>
      i === index ? { ...opt, [field]: value } : opt,
    );
    onChange('recitalOptions', updated);
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Admission Settings</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Configure age limits, form availability dates, time zone choices, and recital group options.
        </p>
      </div>

      {/* Age range */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#202923]">Age Limits</h3>
        <div className="grid grid-cols-2 gap-4">
          <FieldRow label="Minimum applicant age" htmlFor="af-age-min">
            <input
              id="af-age-min"
              type="number"
              min={1}
              value={state.minimumAge}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isInteger(v) && v > 0) onChange('minimumAge', v);
              }}
              className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
            />
            {errors.minimumAge && (
              <p className="mt-1 text-xs text-[#B42318]">{errors.minimumAge}</p>
            )}
          </FieldRow>
          <FieldRow label="Maximum applicant age" htmlFor="af-age-max">
            <input
              id="af-age-max"
              type="number"
              min={state.minimumAge}
              value={state.maximumAge}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isInteger(v) && v >= state.minimumAge) onChange('maximumAge', v);
              }}
              className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
            />
            {errors.maximumAge && (
              <p className="mt-1 text-xs text-[#B42318]">{errors.maximumAge}</p>
            )}
          </FieldRow>
        </div>
      </div>

      {/* Dates */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#202923]">Form Availability</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldRow
            label="Registration opens"
            htmlFor="af-opens"
            hint="Leave blank to open immediately when published."
          >
            <input
              id="af-opens"
              type="datetime-local"
              value={state.opensAt}
              onChange={(e) => onChange('opensAt', e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
            />
          </FieldRow>
          <FieldRow
            label="Registration closes"
            htmlFor="af-closes"
            hint="Leave blank for no closing date."
          >
            <input
              id="af-closes"
              type="datetime-local"
              value={state.closesAt}
              onChange={(e) => onChange('closesAt', e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D4D8CE] bg-white px-3.5 text-sm text-[#202923] focus:outline-none focus:ring-2 focus:ring-[#173D35]/30 focus:border-[#173D35]"
            />
          </FieldRow>
        </div>
      </div>

      {/* Time zone options */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#202923]">Time Zone Options</h3>
        <p className="text-xs text-[#737B75]">One option per line. These appear in the time zone dropdown on the application form.</p>
        <TextareaInput
          id="af-timezones"
          value={tzText}
          onChange={handleTzChange}
          rows={6}
          placeholder="Asia/Karachi (PKT UTC+5)&#10;Europe/London (UTC+0)"
        />
      </div>

      {/* Recital groups */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#202923]">Recital Group Options</h3>
          <button
            type="button"
            onClick={addRecitalGroup}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#D4D8CE] text-xs font-medium text-[#202923] hover:bg-[#F7F5ED]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Group
          </button>
        </div>
        <p className="text-xs text-[#737B75]">Configure the weekly recital group choices applicants can select.</p>
        {state.recitalOptions.length === 0 && (
          <p className="text-sm text-[#737B75] italic py-2">No recital groups yet. Add at least one.</p>
        )}
        <div className="space-y-2">
          {state.recitalOptions.map((opt, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center rounded-lg border border-[#E7E9E3] bg-white p-3"
            >
              <input
                type="text"
                value={opt.label}
                onChange={(e) => updateRecitalGroup(i, 'label', e.target.value)}
                placeholder="Group name"
                className="h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
              />
              <input
                type="text"
                value={opt.schedule}
                onChange={(e) => updateRecitalGroup(i, 'schedule', e.target.value)}
                placeholder="Schedule text"
                className="h-9 rounded-md border border-[#D4D8CE] bg-white px-2.5 text-xs text-[#202923] focus:outline-none focus:ring-1 focus:ring-[#173D35]/30"
              />
              <button
                type="button"
                onClick={() => removeRecitalGroup(i)}
                className="h-9 w-9 flex items-center justify-center rounded-md border border-[#E7E9E3] text-[#B42318] hover:bg-[#FDF3F2]"
                title="Remove group"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Step 5: Preview & Publish ─────────────────────────────────────────────────

function Step5Preview({
  state,
  mode,
  batchName,
  onSaveDraft,
  onPublish,
  isSaving,
  isPublishing,
  submitError,
  savedResult,
}: {
  state: AdmissionFormState;
  mode: 'create' | 'edit';
  batchName: string;
  onSaveDraft: () => void;
  onPublish: () => void;
  isSaving: boolean;
  isPublishing: boolean;
  submitError: string | null;
  savedResult: { formId: string; slug: string; status: 'draft' | 'published' } | null;
}) {
  const [copied, setCopied] = useState(false);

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

  // Build a RegistrationFormConfiguration subset from state for preview
  const admissionConfig: Partial<RegistrationFormConfiguration> = {
    minimumAge: state.minimumAge,
    maximumAge: state.maximumAge,
    timeZoneOptions: state.timeZoneOptions,
    recitalOptions: state.recitalOptions,
    genderOptions: DEFAULT_REGISTRATION_CONFIGURATION.genderOptions,
    arabicReadingOptions: DEFAULT_REGISTRATION_CONFIGURATION.arabicReadingOptions,
    weeklyCommitmentOptions: DEFAULT_REGISTRATION_CONFIGURATION.weeklyCommitmentOptions,
    submitLabel: DEFAULT_REGISTRATION_CONFIGURATION.submitLabel,
    personalDetailsTitle: DEFAULT_REGISTRATION_CONFIGURATION.personalDetailsTitle,
    cohortRecitalTitle: DEFAULT_REGISTRATION_CONFIGURATION.cohortRecitalTitle,
    studyReadinessTitle: DEFAULT_REGISTRATION_CONFIGURATION.studyReadinessTitle,
    supervisionFallback: state.supervisionOverride || DEFAULT_REGISTRATION_CONFIGURATION.supervisionFallback,
    commitmentsEnabled: state.commitmentsEnabled,
    commitmentsTitle: state.commitmentsTitle,
    commitmentsCheckbox: state.commitmentsCheckbox,
    privacyEnabled: state.privacyEnabled,
    privacyTitle: state.privacyTitle,
    privacyText: state.privacyText,
    privacyCheckbox: state.privacyCheckbox,
    fields: {
      fullName: { label: state.fieldSettings.fullName.label, placeholder: state.fieldSettings.fullName.placeholder, required: true },
      email: { label: state.fieldSettings.email.label, placeholder: state.fieldSettings.email.placeholder, required: true },
      age: state.fieldSettings.age,
      phone: state.fieldSettings.phone,
      country: state.fieldSettings.country,
      nationality: state.fieldSettings.nationality,
      timeZone: state.fieldSettings.timeZone,
      batch: state.fieldSettings.batch,
      gender: state.fieldSettings.gender,
      recitalGroup: state.fieldSettings.recitalGroup,
      arabicReadingLevel: state.fieldSettings.arabicReadingLevel,
      weeklyCommitment: state.fieldSettings.weeklyCommitment,
      motivation: state.fieldSettings.motivation,
      priorMutoonExperience: state.fieldSettings.priorMutoonExperience,
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[#173D35]">Preview & Publish</h2>
        <p className="mt-1 text-sm text-[#525D56]">
          Review the public application form below, then save as draft or publish it.
        </p>
      </div>

      {/* Published success banner */}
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

      {/* Draft saved banner */}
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
        formType="new_admission"
        title={state.title || 'Form Title'}
        welcomeMessage={state.welcomeMessage}
        instructions={state.applicationInstructions}
        batchNames={batchName ? [batchName] : []}
        admissionConfig={admissionConfig}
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

export default function AdmissionFormBuilder({
  mode,
  initialBatchId,
  initialData,
  formId,
  onSuccess,
}: AdmissionFormBuilderProps) {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<AdmissionFormState>(() => ({
    ...DEFAULT_STATE,
    ...initialData,
    batchId: initialData?.batchId ?? initialBatchId ?? '',
  }));
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    formId: string;
    slug: string;
    status: 'draft' | 'published';
  } | null>(null);

  const { data: batches = [], isLoading: batchesLoading } = useAdminBatches();
  const { create, update, publish } = useAdminRegistrationFormsMutations();

  const selectedBatch = batches.find((b) => b.id === state.batchId);
  const batchName = selectedBatch ? selectedBatch.name : '';

  // If initialBatchId is given and batch data has loaded, set it
  useEffect(() => {
    if (initialBatchId && !state.batchId && batches.length > 0) {
      setState((prev) => ({ ...prev, batchId: initialBatchId }));
    }
  }, [initialBatchId, batches, state.batchId]);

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

  function onChange<K extends keyof AdmissionFormState>(key: K, value: AdmissionFormState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  }

  function validateStep(targetStep: number): boolean {
    const newErrors: Partial<Record<string, string>> = {};

    if (targetStep > 0) {
      if (!state.batchId) newErrors.batchId = 'Please select a batch for this admission form.';
      if (!state.title.trim()) newErrors.title = 'Form title is required.';
    }

    if (targetStep >= 4) {
      if (state.maximumAge < state.minimumAge) {
        newErrors.maximumAge = 'Maximum age must be equal to or greater than the minimum age.';
      }
      if (state.recitalOptions.length === 0) {
        newErrors.recitalOptions = 'At least one recital group option is required.';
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

  function buildConfiguration(): RegistrationFormConfiguration {
    const fields = { ...DEFAULT_REGISTRATION_CONFIGURATION.fields };
    (Object.keys(state.fieldSettings) as FieldKey[]).forEach((key) => {
      const setting = state.fieldSettings[key];
      (fields[key] as unknown as Record<string, unknown>) = {
        label: setting.label,
        placeholder: setting.placeholder,
        required: LOCKED_REQUIRED_KEYS.includes(key) ? true : setting.required,
        enabled: LOCKED_REQUIRED_KEYS.includes(key) ? true : setting.enabled,
      };
    });

    return {
      ...DEFAULT_REGISTRATION_CONFIGURATION,
      minimumAge: state.minimumAge,
      maximumAge: state.maximumAge,
      timeZoneOptions: state.timeZoneOptions,
      recitalOptions: state.recitalOptions,
      supervisionFallback: state.supervisionOverride || DEFAULT_REGISTRATION_CONFIGURATION.supervisionFallback,
      commitmentsEnabled: state.commitmentsEnabled,
      commitmentsTitle: state.commitmentsTitle,
      commitmentsCheckbox: state.commitmentsCheckbox,
      privacyEnabled: state.privacyEnabled,
      privacyTitle: state.privacyTitle,
      privacyText: state.privacyText,
      privacyCheckbox: state.privacyCheckbox,
      fields,
    };
  }

  function buildPayload() {
    return {
      title: state.title.trim(),
      formType: 'new_admission' as const,
      description: state.description.trim() || undefined,
      instructions: state.applicationInstructions.trim() || undefined,
      batchIds: [state.batchId],
      opensAt: state.opensAt || undefined,
      closesAt: state.closesAt || undefined,
      configuration: buildConfiguration(),
    };
  }

  async function handleSaveDraft() {
    if (!validateStep(4)) return;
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
    if (!validateStep(4)) return;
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
          {mode === 'edit' ? 'Edit Admission Form' : 'Create New Student Admission Form'}
        </h1>
        <p className="mt-1 text-sm text-[#525D56]">
          Build a step-by-step application form for a specific batch. The form will be associated with the batch you select.
        </p>
      </div>

      {/* Step indicator */}
      <StepIndicator steps={STEPS} currentStep={step} />

      {/* Step card */}
      <div className="bg-white rounded-xl border border-[#E7E9E3] shadow-sm px-6 py-7">
        {step === 0 && (
          <Step1BasicInfo
            state={state}
            errors={errors}
            onChange={onChange}
            batches={batches}
            batchesLoading={batchesLoading}
          />
        )}
        {step === 1 && (
          <Step2Welcome state={state} errors={errors} onChange={onChange} batchName={batchName} />
        )}
        {step === 2 && <Step3Fields state={state} onChange={onChange} />}
        {step === 3 && <Step4Settings state={state} errors={errors} onChange={onChange} />}
        {step === 4 && (
          <Step5Preview
            state={state}
            mode={mode}
            batchName={batchName}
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
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
