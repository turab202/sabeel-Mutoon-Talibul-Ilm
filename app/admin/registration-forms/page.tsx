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
} from 'lucide-react';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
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

// ── Form modal ───────────────────────────────────────────────────────────────

interface FormModalProps {
  open: boolean;
  onClose: () => void;
  initial?: ApiRegistrationForm | null;
  activeBatches: { id: string; code: string; name: string; status: string }[];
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
      };
      await onSave(payload as CreateFormPayload | UpdateFormPayload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form.');
    } finally {
      setSaving(false);
    }
  };

  const eligibleBatches = activeBatches.filter((b) => b.status !== 'completed');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Registration Form' : 'Create Registration Form'}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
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

        <div>
          <p className="text-xs font-medium text-[#202923] mb-2">
            Eligible Batches <span className="text-[#737B75]">(select all that apply)</span>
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
          <Button type="submit" size="sm" disabled={saving}>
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
  const { create, update, publish, close, duplicate } = useAdminRegistrationFormsMutations();

  const [createOpen, setCreateOpen] = useState(false);
  const [editForm, setEditForm] = useState<ApiRegistrationForm | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    if (
      !window.confirm(
        `Publish "${form.title}"? This will make the form publicly accessible at /register/${form.slug}.`,
      )
    )
      return;
    try {
      await publish.mutateAsync(form.id);
      setNotice(`"${form.title}" is now published.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to publish form.');
    }
  };

  const handleClose = async (form: ApiRegistrationForm) => {
    if (!window.confirm(`Close registration for "${form.title}"? Submissions will stop being accepted.`))
      return;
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
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void handlePreview(form)}>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview
                  </Button>
                  {form.status === 'draft' || form.status === 'closed' ? (
                    <Button size="sm" onClick={() => void handlePublish(form)}>
                      Publish
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => void handleClose(form)}>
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
