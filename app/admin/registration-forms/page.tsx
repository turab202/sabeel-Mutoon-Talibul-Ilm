'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  FilePlus2,
  Layers,
  Pencil,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import {
  useAdminRegistrationForms,
  useAdminRegistrationFormsMutations,
  type ApiRegistrationForm,
} from '@/hooks/admin/useAdminRegistrationForms';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Helpers ──────────────────────────────────────────────────────────────────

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

// ── Form card ────────────────────────────────────────────────────────────────

interface RegistrationFormCardProps {
  form: ApiRegistrationForm;
  copied: boolean;
  onCopyLink: (form: ApiRegistrationForm) => void;
  onPublish: (form: ApiRegistrationForm) => void;
  onClose: (form: ApiRegistrationForm) => void;
  onDuplicate: (form: ApiRegistrationForm) => void;
  onDelete: (form: ApiRegistrationForm) => void;
}

function RegistrationFormCard({
  form,
  copied,
  onCopyLink,
  onPublish,
  onClose,
  onDuplicate,
  onDelete,
}: RegistrationFormCardProps) {
  const router = useRouter();
  const visibleBatchCodes = form.batches.slice(0, 3).map((batch) => batch.code);
  const remainingBatchCount = Math.max(form.batches.length - 3, 0);
  const canDelete = form.submissionCount === 0;

  return (
    <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-[#173D35]">{form.title}</h2>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push(`/admin/registration-forms/${form.id}/edit`)}
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(`/register/${form.slug}`, '_blank')}
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Preview
          </Button>
          <button
            type="button"
            onClick={() => onCopyLink(form)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2] transition-colors"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          {form.status === 'draft' || form.status === 'closed' ? (
            <Button size="sm" onClick={() => onPublish(form)}>
              Publish
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => onClose(form)}>
              Close Registration
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onDuplicate(form)}>
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            Duplicate
          </Button>
          <span title={canDelete ? undefined : 'Cannot delete a form with submissions'}>
            <Button
              variant="outline"
              size="sm"
              disabled={!canDelete}
              onClick={() => onDelete(form)}
              className="text-[#B42318] border-[#F0C7C3] hover:bg-[#FDF3F2] disabled:opacity-50 disabled:pointer-events-none"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Delete
            </Button>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-[#737B75] border-t border-[#E7E9E3] pt-3">
        <span>
          <strong className="text-[#525D56]">Opens:</strong> {formatDate(form.opensAt)}
        </span>
        <span>
          <strong className="text-[#525D56]">Closes:</strong> {formatDate(form.closesAt)}
        </span>
        <span>
          <strong className="text-[#525D56]">Submissions:</strong> {form.submissionCount}
        </span>
      </div>

      {form.batches.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {visibleBatchCodes.map((code) => (
            <span
              key={code}
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono-tabular font-medium bg-[#FAF8F2] border border-[#E7E9E3] text-[#525D56]"
            >
              {code}
            </span>
          ))}
          {remainingBatchCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono-tabular font-medium bg-[#FAF8F2] border border-[#E7E9E3] text-[#737B75]">
              +{remainingBatchCount} more
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ── Empty section state ──────────────────────────────────────────────────────

function EmptySectionCard({ message }: { message: string }) {
  return (
    <div className="bg-[#FFFFFF] border border-dashed border-[#E7E9E3] rounded-xl shadow-sm p-8 flex flex-col items-center gap-3 text-center">
      <ClipboardList className="w-8 h-8 text-[#D4D8CE]" aria-hidden="true" />
      <p className="text-sm text-[#737B75]">{message}</p>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

function RealAdminRegistrationFormsPage() {
  const router = useRouter();
  const formsQ = useAdminRegistrationForms();
  const batchesQ = useAdminBatches();
  const { publish, close, duplicate, deleteForm } = useAdminRegistrationFormsMutations();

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
  const onboardingForms = forms.filter(
    (form) => form.formType === 'existing_student_onboarding',
  );
  const admissionForms = forms.filter((form) => form.formType === 'new_admission');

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

  const renderSection = (
    title: string,
    subtitle: string,
    sectionForms: ApiRegistrationForm[],
    emptyMessage: string,
  ) => (
    <section className="space-y-3">
      <div className="space-y-0.5">
        <h2 className="text-sm font-semibold text-[#173D35]">{title}</h2>
        <p className="text-xs text-[#737B75]">{subtitle}</p>
      </div>
      {sectionForms.length === 0 ? (
        <EmptySectionCard message={emptyMessage} />
      ) : (
        <div className="space-y-4">
          {sectionForms.map((form) => (
            <RegistrationFormCard
              key={form.id}
              form={form}
              copied={copiedId === form.id}
              onCopyLink={(target) => void handleCopyLink(target)}
              onPublish={(target) => void handlePublish(target)}
              onClose={(target) => void handleClose(target)}
              onDuplicate={(target) => void handleDuplicate(target)}
              onDelete={(target) => setDeleteTarget(target)}
            />
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl shadow-sm p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Admissions &amp; People · {forms.length} Form{forms.length !== 1 ? 's' : ''}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Registration Forms
          </h1>
          <p className="text-sm text-[#525D56]">
            Onboard existing students onto their batches or open admission applications for a
            new batch.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:ml-auto">
          <Button
            variant="secondary"
            size="lg"
            className="bg-[#EFF7F3] text-[#1E6B4B] border-[#C2DFD2] hover:bg-[#E2F0E9]"
            onClick={() => router.push('/admin/registration-forms/new/onboarding')}
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            New Onboarding Form
          </Button>
          <Button size="lg" onClick={() => router.push('/admin/registration-forms/new/admission')}>
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            New Admission Form
          </Button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {renderSection(
        'Existing Student Onboarding',
        'Short forms that let enrolled students connect to their existing batch.',
        onboardingForms,
        'No onboarding forms yet. Create one to let existing students connect to their batch.',
      )}

      {renderSection(
        'New Student Admission',
        'Application forms tied to a specific batch for new admissions.',
        admissionForms,
        'No admission forms yet. Create one to open applications for a batch.',
      )}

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
