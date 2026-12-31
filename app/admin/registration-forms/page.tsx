'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  FilePlus2,
  Layers,
  Pencil,
  Trash2,
} from 'lucide-react';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  useAdminRegistrationForms,
  useAdminRegistrationFormsMutations,
  type ApiRegistrationForm,
  type CreateFormPayload,
  type UpdateFormPayload,
} from '@/hooks/admin/useAdminRegistrationForms';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import {
  DEFAULT_REGISTRATION_CONFIGURATION,
  mergeRegistrationConfiguration,
  type RegistrationChoiceOption,
  type RegistrationFormConfiguration,
} from '@/lib/registration-config';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Helpers ──────────────────────────────────────────────────────────────────

function formTypeBadge(formType: string) {
  if (formType === 'existing_student_onboarding') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]">
        Existing Student Onboarding
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE]">
      New Student Admissions
    </span>
  );
}

function statusBadge(status: string) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]">
        Published
      </span>
    );
  }
  if (status === 'closed') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FDF3F2] text-[#B42318] border border-[#F0C7C3]">
        Closed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F3EE] text-[#737B75] border border-[#E7E9E3]">
      Draft
    </span>
  );
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseChoiceOptions(value: string): RegistrationChoiceOption[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [optionValue, ...labelParts] = line.split('|').map((part) => part.trim());
      return { value: optionValue, label: labelParts.join('|').trim() || optionValue };
    });
}

function formatChoiceOptions(options: RegistrationChoiceOption[]): string {
  return options.map((option) => `${option.value} | ${option.label}`).join('\n');
}

// ── Form modal ───────────────────────────────────────────────────────────────

interface FormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: ApiRegistrationForm | null;
  activeBatches: {
    id: string;
    code: string;
    name: string;
    status: string;
    registrationOpen?: boolean;
  }[];
  onSave: (payload: CreateFormPayload | UpdateFormPayload) => Promise<void>;
}

function FormModal({ open, onClose, initial, activeBatches, onSave }: FormModalProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [formType, setFormType] = useState<'existing_student_onboarding' | 'new_admission'>(
    initial?.formType ?? 'existing_student_onboarding',
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [opensAt, setOpensAt] = useState(
    initial?.opensAt ? initial.opensAt.slice(0, 16) : '',
  );
  const [closesAt, setClosesAt] = useState(
    initial?.closesAt ? initial.closesAt.slice(0, 16) : '',
  );
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>(
    initial?.batches.map((b) => b.id) ?? [],
  );
  const [configuration, setConfiguration] = useState<RegistrationFormConfiguration>(
    DEFAULT_REGISTRATION_CONFIGURATION,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset when re-opened for a different form
  React.useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setTitle(initial?.title ?? '');
    setFormType(initial?.formType ?? 'existing_student_onboarding');
    setDescription(initial?.description ?? '');
    setInstructions(initial?.instructions ?? '');
    setOpensAt(initial?.opensAt ? initial.opensAt.slice(0, 16) : '');
    setClosesAt(initial?.closesAt ? initial.closesAt.slice(0, 16) : '');
    setSelectedBatchIds(initial?.batches.map((b) => b.id) ?? []);
    setConfiguration(mergeRegistrationConfiguration(initial?.configuration));
    setError(null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initial, open]);

  const toggleBatch = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (selectedBatchIds.length === 0) {
      setError('Select at least one batch that is accepting registrations.');
      return;
    }
    if (configuration.maximumAge < configuration.minimumAge) {
      setError('Maximum applicant age must be equal to or greater than the minimum age.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const payload = {
        ...(initial ? { id: initial.id } : {}),
        title: title.trim(),
        formType,
        description: description.trim() || undefined,
        instructions: instructions.trim() || undefined,
        batchIds: selectedBatchIds,
        opensAt: opensAt || undefined,
        closesAt: closesAt || undefined,
        configuration,
      };
      await onSave(payload as CreateFormPayload | UpdateFormPayload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form.');
    } finally {
      setSaving(false);
    }
  };

  const eligibleBatches = activeBatches.filter(
    (batch) =>
      batch.status === 'enrolling' ||
      batch.status === 'active' ||
      batch.registrationOpen === true ||
      selectedBatchIds.includes(batch.id),
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Registration Form' : 'Create Registration Form'}
      size="lg"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="sticky top-0 z-10 -mx-4 -mt-5 flex flex-wrap items-center gap-2 border-b border-[#E7E9E3] bg-white px-4 py-3 sm:-mx-6 sm:px-6">
          <span className="mr-auto text-xs text-[#525D56]">
            Configure the public application below before publishing.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              document.getElementById('rf-public-content')?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            Edit Public Content
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              document.getElementById('rf-eligible-batches')?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            Choose Batches
          </Button>
        </div>
        {error && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <FieldWrapper label="Form Title" htmlFor="rf-title" required>
          <Input
            id="rf-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Batch 9 Onboarding Form"
          />
        </FieldWrapper>

        <FieldWrapper label="Form Type" htmlFor="rf-type" required>
          <Select
            id="rf-type"
            value={formType}
            onChange={(e) =>
              setFormType(e.target.value as 'existing_student_onboarding' | 'new_admission')
            }
          >
            <option value="existing_student_onboarding">Existing Student Onboarding</option>
            <option value="new_admission">New Student Admissions</option>
          </Select>
        </FieldWrapper>

        <FieldWrapper label="Description (optional)" htmlFor="rf-desc">
          <Textarea
            id="rf-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description shown on the public registration page"
          />
        </FieldWrapper>

        <FieldWrapper label="Instructions for Applicants (optional)" htmlFor="rf-instr">
          <Textarea
            id="rf-instr"
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Instructions displayed above the form fields"
          />
        </FieldWrapper>

        <section id="rf-public-content" className="scroll-mt-16 space-y-3 border-y border-[#E7E9E3] py-4">
          <h3 className="text-sm font-semibold text-[#202923]">Public Registration Content</h3>
          <p className="text-xs text-[#737B75]">
            These values are shown on the public new-admission page. They start with the current
            default copy and are saved with this form.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Registration Status Label" htmlFor="rf-registration-label">
              <Input
                id="rf-registration-label"
                value={configuration.registrationLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, registrationLabel: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Submit Button Text" htmlFor="rf-submit-label">
              <Input
                id="rf-submit-label"
                value={configuration.submitLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, submitLabel: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Personal Details Section Title" htmlFor="rf-personal-title">
              <Input
                id="rf-personal-title"
                value={configuration.personalDetailsTitle}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, personalDetailsTitle: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Cohort & Recital Section Title" htmlFor="rf-cohort-title">
              <Input
                id="rf-cohort-title"
                value={configuration.cohortRecitalTitle}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, cohortRecitalTitle: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Study Readiness Section Title" htmlFor="rf-study-title">
              <Input
                id="rf-study-title"
                value={configuration.studyReadinessTitle}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, studyReadinessTitle: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Supervision Section Title" htmlFor="rf-supervision-label">
              <Input
                id="rf-supervision-label"
                value={configuration.supervisionLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, supervisionLabel: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Default Supervisor Text" htmlFor="rf-supervision-fallback">
              <Input
                id="rf-supervision-fallback"
                value={configuration.supervisionFallback}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, supervisionFallback: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Lessons Section Title" htmlFor="rf-lessons-label">
              <Input
                id="rf-lessons-label"
                value={configuration.lessonsLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, lessonsLabel: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Lessons Text" htmlFor="rf-lessons-text">
              <Input
                id="rf-lessons-text"
                value={configuration.lessonsText}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, lessonsText: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Mutoon Section Title" htmlFor="rf-texts-label">
              <Input
                id="rf-texts-label"
                value={configuration.textsLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, textsLabel: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Recital Section Title" htmlFor="rf-recital-label">
              <Input
                id="rf-recital-label"
                value={configuration.recitalLabel}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, recitalLabel: e.target.value }))}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Default Mutoon Texts (one per line)" htmlFor="rf-texts">
              <Textarea
                id="rf-texts"
                rows={5}
                value={configuration.textsFallback.join('\n')}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  textsFallback: e.target.value.split('\n').map((line) => line.trim()).filter(Boolean),
                }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Program Commitments (one per line)" htmlFor="rf-commitments">
              <Textarea
                id="rf-commitments"
                rows={5}
                value={configuration.commitments.join('\n')}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  commitments: e.target.value.split('\n').map((line) => line.trim()).filter(Boolean),
                }))}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Time Zone Choices (value | label — one per line)" htmlFor="rf-timezones">
              <Textarea
                id="rf-timezones"
                rows={5}
                value={formatChoiceOptions(configuration.timeZoneOptions)}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  timeZoneOptions: parseChoiceOptions(e.target.value),
                }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Reading Choices (value | label — one per line)" htmlFor="rf-arabic-options">
              <Textarea
                id="rf-arabic-options"
                rows={5}
                value={formatChoiceOptions(configuration.arabicReadingOptions)}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  arabicReadingOptions: parseChoiceOptions(e.target.value).filter(
                    (option): option is RegistrationChoiceOption<
                      'fluent_with_harakaat' | 'intermediate' | 'beginner'
                    > =>
                      option.value === 'fluent_with_harakaat' ||
                      option.value === 'intermediate' ||
                      option.value === 'beginner',
                  ),
                }))}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Weekly Commitment Choices (value | label — one per line)" htmlFor="rf-weekly-options">
              <Textarea
                id="rf-weekly-options"
                rows={4}
                value={formatChoiceOptions(configuration.weeklyCommitmentOptions)}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  weeklyCommitmentOptions: parseChoiceOptions(e.target.value),
                }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Gender Choice Labels (female | label, male | label)" htmlFor="rf-gender-options">
              <Textarea
                id="rf-gender-options"
                rows={4}
                value={formatChoiceOptions(configuration.genderOptions)}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  genderOptions: parseChoiceOptions(e.target.value).filter(
                    (option): option is RegistrationChoiceOption<'female' | 'male'> =>
                      option.value === 'female' || option.value === 'male',
                  ),
                }))}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Minimum Applicant Age" htmlFor="rf-age-min">
              <Input
                id="rf-age-min"
                type="number"
                min={1}
                max={configuration.maximumAge}
                value={configuration.minimumAge}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (Number.isInteger(value) && value > 0) {
                    setConfiguration((prev) => ({ ...prev, minimumAge: value }));
                  }
                }}
              />
            </FieldWrapper>
            <FieldWrapper label="Maximum Applicant Age" htmlFor="rf-age-max">
              <Input
                id="rf-age-max"
                type="number"
                min={configuration.minimumAge}
                value={configuration.maximumAge}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  if (Number.isInteger(value) && value >= configuration.minimumAge) {
                    setConfiguration((prev) => ({ ...prev, maximumAge: value }));
                  }
                }}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Recital Groups (value | label | schedule — one per line)" htmlFor="rf-recital-options">
              <Textarea
                id="rf-recital-options"
                rows={5}
                value={configuration.recitalOptions.map((option) => `${option.value} | ${option.label} | ${option.schedule}`).join('\n')}
                onChange={(e) => setConfiguration((prev) => ({
                  ...prev,
                  recitalOptions: e.target.value.split('\n').map((line) => line.trim()).filter(Boolean).map((line, index) => {
                    const [value, label, ...scheduleParts] = line.split('|').map((part) => part.trim());
                    return {
                      value: value || `group_${index + 1}`,
                      label: label || `Group ${index + 1}`,
                      schedule: scheduleParts.join('|'),
                    };
                  }),
                }))}
              />
            </FieldWrapper>
            <div className="space-y-4">
              <FieldWrapper label="Commitments Title" htmlFor="rf-commitments-title">
                <Input
                  id="rf-commitments-title"
                  value={configuration.commitmentsTitle}
                  onChange={(e) => setConfiguration((prev) => ({ ...prev, commitmentsTitle: e.target.value }))}
                />
              </FieldWrapper>
              <FieldWrapper label="Commitments Checkbox Text" htmlFor="rf-commitments-checkbox">
                <Textarea
                  id="rf-commitments-checkbox"
                  rows={2}
                  value={configuration.commitmentsCheckbox}
                  onChange={(e) => setConfiguration((prev) => ({ ...prev, commitmentsCheckbox: e.target.value }))}
                />
              </FieldWrapper>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Privacy Section Title" htmlFor="rf-privacy-title">
              <Input
                id="rf-privacy-title"
                value={configuration.privacyTitle}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, privacyTitle: e.target.value }))}
              />
            </FieldWrapper>
            <FieldWrapper label="Privacy Checkbox Text" htmlFor="rf-privacy-checkbox">
              <Input
                id="rf-privacy-checkbox"
                value={configuration.privacyCheckbox}
                onChange={(e) => setConfiguration((prev) => ({ ...prev, privacyCheckbox: e.target.value }))}
              />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Privacy and Recording Text" htmlFor="rf-privacy-text">
            <Textarea
              id="rf-privacy-text"
              rows={4}
              value={configuration.privacyText}
              onChange={(e) => setConfiguration((prev) => ({ ...prev, privacyText: e.target.value }))}
            />
          </FieldWrapper>

          <section className="space-y-3 rounded-lg border border-[#E7E9E3] p-4">
            <h4 className="text-xs font-semibold text-[#202923]">Application Field Labels</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  ['fullName', 'Full name'],
                  ['email', 'Email address'],
                  ['age', 'Age'],
                  ['phone', 'Phone number'],
                  ['country', 'Country'],
                  ['nationality', 'Nationality'],
                  ['timeZone', 'Time zone'],
                  ['batch', 'Batch selection'],
                  ['gender', 'Gender'],
                  ['recitalGroup', 'Recital group'],
                  ['arabicReadingLevel', 'Arabic reading level'],
                  ['weeklyCommitment', 'Weekly commitment'],
                  ['motivation', 'Motivation'],
                  ['priorMutoonExperience', 'Prior experience'],
                ] as const
              ).map(([fieldKey, defaultLabel]) => {
                const field = configuration.fields[fieldKey];
                const requiredForAdmission =
                  fieldKey === 'fullName' ||
                  fieldKey === 'email' ||
                  fieldKey === 'phone' ||
                  fieldKey === 'batch' ||
                  fieldKey === 'gender' ||
                  fieldKey === 'recitalGroup';
                return (
                  <div key={fieldKey} className="grid grid-cols-1 gap-2 rounded-lg bg-[#FAF8F2] p-3">
                    <FieldWrapper label={`${defaultLabel} label`} htmlFor={`rf-field-${fieldKey}-label`}>
                      <Input
                        id={`rf-field-${fieldKey}-label`}
                        value={field.label}
                        onChange={(e) => setConfiguration((prev) => ({
                          ...prev,
                          fields: {
                            ...prev.fields,
                            [fieldKey]: { ...prev.fields[fieldKey], label: e.target.value },
                          },
                        }))}
                      />
                    </FieldWrapper>
                    <FieldWrapper label={`${defaultLabel} placeholder`} htmlFor={`rf-field-${fieldKey}-placeholder`}>
                      <Input
                        id={`rf-field-${fieldKey}-placeholder`}
                        value={field.placeholder ?? ''}
                        onChange={(e) => setConfiguration((prev) => ({
                          ...prev,
                          fields: {
                            ...prev.fields,
                            [fieldKey]: { ...prev.fields[fieldKey], placeholder: e.target.value },
                          },
                        }))}
                        placeholder="No placeholder"
                      />
                    </FieldWrapper>
                    <label className="flex items-center gap-2 text-xs text-[#525D56]">
                      <input
                        type="checkbox"
                        checked={requiredForAdmission || field.required}
                        disabled={requiredForAdmission}
                        onChange={(e) => setConfiguration((prev) => ({
                          ...prev,
                          fields: {
                            ...prev.fields,
                            [fieldKey]: { ...prev.fields[fieldKey], required: e.target.checked },
                          },
                        }))}
                        className="accent-[#173D35]"
                      />
                      {requiredForAdmission ? 'Always required for admission' : 'Required'}
                    </label>
                  </div>
                );
              })}
            </div>
          </section>
        </section>

        <div id="rf-eligible-batches" className="scroll-mt-16">
          <p className="text-xs font-medium text-[#202923] mb-2">
            Eligible Batches{' '}
            <span className="text-[#737B75]">
              (choose at least one batch that is accepting registrations)
            </span>
          </p>
          {eligibleBatches.length === 0 ? (
            <p className="text-xs text-[#737B75]">No active batches found.</p>
          ) : (
            <div className="border border-[#E7E9E3] rounded-lg divide-y divide-[#E7E9E3] max-h-48 overflow-y-auto">
              {eligibleBatches.map((b) => (
                <label
                  key={b.id}
                  className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-[#FAF8F2] text-sm"
                >
                  <input
                    type="checkbox"
                    className="rounded border-[#D4D8CE] accent-[#173D35]"
                    checked={selectedBatchIds.includes(b.id)}
                    onChange={() => toggleBatch(b.id)}
                  />
                  <span className="text-[#202923]">
                    <strong className="font-mono-tabular text-xs text-[#737B75]">{b.code}</strong>
                    {' — '}
                    {b.name}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="Opens At (optional)" htmlFor="rf-opens">
            <Input
              id="rf-opens"
              type="datetime-local"
              value={opensAt}
              onChange={(e) => setOpensAt(e.target.value)}
            />
          </FieldWrapper>
          <FieldWrapper label="Closes At (optional)" htmlFor="rf-closes">
            <Input
              id="rf-closes"
              type="datetime-local"
              value={closesAt}
              onChange={(e) => setClosesAt(e.target.value)}
            />
          </FieldWrapper>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={saving} disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save Changes' : 'Create Form'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

function RealAdminRegistrationFormsPage() {
  const formsQ = useAdminRegistrationForms();
  const batchesQ = useAdminBatches();
  const { create, update, publish, close, duplicate, deleteForm } = useAdminRegistrationFormsMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [editForm, setEditForm] = useState<ApiRegistrationForm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [publishTarget, setPublishTarget] = useState<ApiRegistrationForm | null>(null);
  const [closeTarget, setCloseTarget] = useState<ApiRegistrationForm | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiRegistrationForm | null>(null);

  if (formsQ.isLoading || batchesQ.isLoading) {
    return <QuerySkeleton text="Loading registration forms…" />;
  }
  if (formsQ.error) {
    return <QueryError error={formsQ.error} onRetry={() => void formsQ.refetch()} />;
  }

  const forms = formsQ.data ?? [];
  const batches = batchesQ.data ?? [];

  const handleSaveCreate = async (payload: CreateFormPayload | UpdateFormPayload) => {
    await create.mutateAsync(payload as CreateFormPayload);
    setNotice('Registration form created.');
  };

  const handleSaveEdit = async (payload: CreateFormPayload | UpdateFormPayload) => {
    await update.mutateAsync(payload as UpdateFormPayload);
    setNotice('Registration form updated.');
  };

  const handlePublish = async (form: ApiRegistrationForm) => {
    try {
      await publish.mutateAsync(form.id);
      setNotice(`"${form.title}" is now published.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to publish form.');
    }
  };

  const handleClose = async (form: ApiRegistrationForm) => {
    try {
      await close.mutateAsync(form.id);
      setNotice(`"${form.title}" registration closed.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to close form.');
    }
  };

  const handleDuplicate = async (form: ApiRegistrationForm) => {
    try {
      await duplicate.mutateAsync(form.id);
      setNotice(`Duplicated "${form.title}" as a new draft.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to duplicate form.');
    }
  };

  const handleDelete = async (form: ApiRegistrationForm) => {
    try {
      await deleteForm.mutateAsync(form.id);
      setNotice(`"${form.title}" has been deleted.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to delete form.');
    }
  };

  const handleCopyLink = async (form: ApiRegistrationForm) => {
    const url = `${window.location.origin}/register/${form.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(form.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setNotice(`Link: ${url}`);
    }
  };

  const handlePreview = (form: ApiRegistrationForm) => {
    window.open(`/register/${form.slug}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Admissions &amp; People · {forms.length} Form{forms.length !== 1 ? 's' : ''}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Registration Forms
          </h1>
          <p className="text-sm text-[#525D56]">
            Create and publish registration forms to open public application windows for new and
            existing students.
          </p>
        </div>
        <Button size="lg" onClick={() => setCreateOpen(true)}>
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          Create Form
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {forms.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] border-dashed rounded-xl p-12 flex flex-col items-center gap-4 text-center">
          <ClipboardList className="w-10 h-10 text-[#D4D8CE]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-[#202923]">No registration forms yet</p>
            <p className="text-sm text-[#737B75] mt-1">
              Create a form to open a public registration window for a batch.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            Create First Form
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {forms.map((form) => (
            <div
              key={form.id}
              className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-4"
            >
              {/* Top row */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#202923]">{form.title}</h2>
                    {formTypeBadge(form.formType)}
                    {statusBadge(form.status)}
                  </div>
                  {form.description && (
                    <p className="text-sm text-[#525D56]">{form.description}</p>
                  )}
                  <p className="text-xs font-mono-tabular text-[#737B75]">
                    /register/{form.slug}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => setEditForm(form)}>
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit Form &amp; Content
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void handlePreview(form)}>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview
                  </Button>
                  {form.status === 'draft' || form.status === 'closed' ? (
                    <Button size="sm" onClick={() => setPublishTarget(form)}>
                      Publish
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setCloseTarget(form)}>
                      Close Registration
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDuplicate(form)}
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    Duplicate
                  </Button>
                  <button
                    type="button"
                    onClick={() => void handleCopyLink(form)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2] transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    {copiedId === form.id ? 'Copied!' : 'Copy Link'}
                  </button>
                  {form.submissionCount === 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(form)}
                      className="text-[#B42318] border-[#F0C7C3] hover:bg-[#FDF3F2]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#737B75] border-t border-[#E7E9E3] pt-3">
                <span>
                  <strong className="text-[#525D56]">Opens:</strong> {formatDate(form.opensAt)}
                </span>
                <span>
                  <strong className="text-[#525D56]">Closes:</strong>{' '}
                  {formatDate(form.closesAt)}
                </span>
                <span>
                  <strong className="text-[#525D56]">Submissions:</strong>{' '}
                  {form.submissionCount}
                </span>
              </div>

              {/* Eligible batch chips */}
              {form.batches.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.batches.map((b) => (
                    <span
                      key={b.id}
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono-tabular font-medium bg-[#FAF8F2] border border-[#E7E9E3] text-[#525D56]"
                    >
                      {b.code}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      <FormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        initial={null}
        activeBatches={batches}
        onSave={handleSaveCreate}
      />

      {/* Edit modal */}
      <FormModal
        open={Boolean(editForm)}
        onClose={() => setEditForm(null)}
        initial={editForm}
        activeBatches={batches}
        onSave={handleSaveEdit}
      />

      <ConfirmDialog
        open={Boolean(publishTarget)}
        onClose={() => setPublishTarget(null)}
        onConfirm={() => {
          if (publishTarget) void handlePublish(publishTarget);
        }}
        title="Publish registration form?"
        message={
          publishTarget
            ? `Publish "${publishTarget.title}"? This will make the form publicly accessible at /register/${publishTarget.slug}.`
            : ''
        }
        confirmLabel="Publish Form"
      />

      <ConfirmDialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        onConfirm={() => {
          if (closeTarget) void handleClose(closeTarget);
        }}
        title="Close registration?"
        message={
          closeTarget
            ? `Close registration for "${closeTarget.title}"? Submissions will stop being accepted.`
            : ''
        }
        confirmLabel="Close Registration"
        variant="danger"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget);
        }}
        title="Delete registration form?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Form"
        variant="danger"
      />
    </div>
  );
}

// ── Mock stub ─────────────────────────────────────────────────────────────────

function MockAdminRegistrationFormsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Admissions &amp; People · Registration Forms</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Registration Forms</h1>
        <p className="text-sm text-[#525D56]">
          Registration forms management is only available in real (non-mock) mode. Set{' '}
          <code className="font-mono text-xs bg-[#FAF8F2] px-1 rounded">
            NEXT_PUBLIC_USE_MOCK_DATA=false
          </code>{' '}
          to use this feature.
        </p>
      </div>
    </div>
  );
}

export default function AdminRegistrationFormsPage() {
  return isMock ? <MockAdminRegistrationFormsPage /> : <RealAdminRegistrationFormsPage />;
}
