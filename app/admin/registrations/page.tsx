'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Copy,
  DoorClosed,
  DoorOpen,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { useAdminRegistrations } from '@/hooks/admin/useAdminRegistrations';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiRegistrationRow, ApiBatch } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const GROUP_PREFERENCE_LABELS: Record<string, string> = {
  group_1: 'Group 1 · Sat 8:30 PM PKT',
  group_2: 'Group 2 · Sat 8:00 AM PKT',
  group_3: 'Group 3 · Sun 2:00 PM PKT',
};

function RealAdminRegistrationsPage() {
  const registrationsQ = useAdminRegistrations();
  const batchesQ = useAdminBatches();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [reviewApp, setReviewApp] = useState<ApiRegistrationRow | null>(null);
  const [reviewStatus, setReviewStatus] = useState('under_review');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [approveResult, setApproveResult] = useState<{ activationLink: string; emailSent: boolean; isNewAccount: boolean; emailError?: string | null } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  if (registrationsQ.isLoading || batchesQ.isLoading) return <QuerySkeleton text="Loading registrations..." />;
  if (registrationsQ.error) return <QueryError error={registrationsQ.error} onRetry={() => void registrationsQ.refetch()} />;
  if (batchesQ.error) return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;

  const registrations = registrationsQ.data?.data ?? [];
  const batches = batchesQ.data ?? [];
  const enrollingBatches = batches.filter((b) => b.status === 'enrolling');

  const openReviewModal = (reg: ApiRegistrationRow) => {
    setReviewApp(reg);
    setReviewStatus(reg.status);
    setReviewerNotes(reg.reviewerNotes ?? '');
    setFormError(null);
    setApproveError(null);
    setApproveResult(null);
    setLinkCopied(false);
  };

  const handleCloseRegistration = async (batch: ApiBatch) => {
    try {
      await apiFetch(`/api/admin/batches/${batch.id}`, { method: 'PATCH', body: { status: 'active' } });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice(`Closed registration for ${batch.code}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to close registration.');
    }
  };

  const handleApprove = async () => {
    if (!reviewApp) return;
    setApproving(true);
    setApproveError(null);
    try {
      const result = await apiFetch<{ userId: string; isNewAccount: boolean; activationLink: string; emailSent: boolean; emailError?: string | null }>(
        `/api/admin/registrations/${reviewApp.id}`,
        { method: 'PATCH', body: { action: 'approve' } },
      );
      setApproveResult({ activationLink: result.activationLink, emailSent: result.emailSent, isNewAccount: result.isNewAccount, emailError: result.emailError });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
      setNotice(`Approved ${reviewApp.fullName}. ${result.isNewAccount ? 'New account created.' : 'Linked to existing account.'}`);
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setApproving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!approveResult) return;
    try {
      await navigator.clipboard.writeText(approveResult.activationLink);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      setNotice(`Activation link: ${approveResult.activationLink}`);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApp) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch(`/api/admin/registrations/${reviewApp.id}/status`, {
        method: 'PATCH',
        body: { status: reviewStatus, reviewerNotes: reviewerNotes.trim() || undefined },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
      setNotice(`Updated ${reviewApp.referenceCode} to "${reviewStatus.replace('_', ' ')}".`);
      setReviewApp(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<ApiRegistrationRow>[] = [
    { key: 'applicant', header: 'Applicant', render: (row) => (<div><p className="font-medium text-[#202923]">{row.fullName}</p><p className="text-xs font-mono-tabular text-[#737B75]">{row.referenceCode} · {row.email}</p></div>) },
    { key: 'profile', header: 'Details & Time Zone', render: (row) => (<div className="text-xs text-[#525D56] space-y-0.5"><p>{row.country}{row.nationality ? ` (${row.nationality})` : ''} {row.age ? `· Age ${row.age}` : ''}</p><p className="text-[#737B75]">{row.timeZone}</p></div>) },
    { key: 'recital', header: 'Reading & Recital Slot', render: (row) => (<div className="text-xs text-[#525D56] space-y-0.5"><p className="capitalize">{row.arabicReadingLevel.replaceAll('_', ' ')}</p><p className="text-[#737B75]">{row.recitalGroupPreference ? (GROUP_PREFERENCE_LABELS[row.recitalGroupPreference] ?? row.recitalGroupPreference) : row.weeklyCommitmentHours}</p></div>) },
    { key: 'submitted', header: 'Submitted', render: (row) => (<span className="text-xs font-mono-tabular text-[#737B75]">{row.submittedAt}</span>) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', header: 'Review', align: 'right', render: (row) => (<Button variant="outline" size="sm" onClick={() => openReviewModal(row)}><ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" /><span>Review</span></Button>) },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Admissions Queue · {registrationsQ.data?.total ?? registrations.length} Applications</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Registration &amp; Admissions Window Management</h1>
        <p className="text-sm text-[#525D56]">Control whether public registration is open or closed, review applications, and update application decisions.</p>
      </div>

      <Card>
        <CardHeader
          title="Public Registration Window Status"
          subtitle="Automatically updates the public Home page, Header CTA, and /register page"
          action={
            <button type="button" onClick={() => router.push('/admin/registration-forms')} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline">
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              Manage Registration Forms
            </button>
          }
        />
        <div className="mt-4">
          {enrollingBatches.length > 0 ? (
            <div className="space-y-3">
              {enrollingBatches.map((b) => (
                <div key={b.id} className="bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B]"><DoorOpen className="w-4 h-4" aria-hidden="true" /><span>Public Registration Currently Open</span></div>
                    <p className="text-sm font-semibold text-[#202923]">{b.code} — {b.name}</p>
                    <p className="text-xs text-[#525D56]">Deadline: {b.registrationDeadline ?? 'Open until full'} · Start: {b.startDate}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void handleCloseRegistration(b)}>
                    <DoorClosed className="w-3.5 h-3.5" aria-hidden="true" /><span>Close {b.code} Registration</span>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#B4690E]"><Lock className="w-4 h-4" aria-hidden="true" /><span>Public Registration Currently Closed</span></div>
                <p className="text-sm font-semibold text-[#202923]">Visitors to /register see the Closed Window notice and Next Cohort Waitlist form.</p>
              </div>
              <Link href="/admin/registration-forms" className="inline-flex items-center gap-1.5 justify-center h-9 px-3.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] shrink-0">
                <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />Open Registration Form
              </Link>
            </div>
          )}
        </div>
      </Card>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{notice}</span>
        </div>
      )}

      <DataTable
        data={registrations}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search applicant, code, or country..."
        searchableText={(row) => `${row.fullName} ${row.referenceCode} ${row.country} ${row.email}`}
        filterOptions={[
          { label: 'Submitted', value: 'submitted' },
          { label: 'Under Review', value: 'under_review' },
          { label: 'Reading Check', value: 'interview_scheduled' },
          { label: 'Accepted', value: 'accepted' },
          { label: 'Waitlisted', value: 'waitlisted' },
          { label: 'Declined', value: 'declined' },
        ]}
        filterValue={(row) => row.status}
      />

      <Modal open={Boolean(reviewApp)} onClose={() => setReviewApp(null)} title={`Review Application — ${reviewApp?.referenceCode ?? ''}`} description={reviewApp ? `${reviewApp.fullName} · ${reviewApp.email}` : undefined}>
        {reviewApp && (
          <form onSubmit={(e) => void handleSaveReview(e)} className="space-y-4">
            {formError && (
              <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span>
              </div>
            )}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2 text-xs text-[#525D56]">
              <p><strong className="text-[#202923]">WhatsApp / Phone:</strong> {reviewApp.phone} · <strong className="text-[#202923]">Country:</strong> {reviewApp.country}</p>
              <p><strong className="text-[#202923]">Prior Mutoon Experience:</strong> {reviewApp.priorMutoonExperience || 'None noted'}</p>
              {reviewApp.motivation && <p><strong className="text-[#202923]">Motivation:</strong> {reviewApp.motivation}</p>}
              <p><strong className="text-[#202923]">Covenants:</strong> Program Rules {reviewApp.agreedExpectations ? 'Accepted' : 'Pending'} · Sisters Privacy {reviewApp.agreedPrivacyCovenant ? 'Accepted' : 'Pending'}</p>
            </div>
            <FieldWrapper label="Application Decision" htmlFor="app-status" required>
              <Select id="app-status" value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="interview_scheduled">Reading Check Scheduled</option>
                <option value="accepted">Accepted</option>
                <option value="waitlisted">Waitlisted</option>
                <option value="declined">Declined</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Reviewer Notes (Visible on Status Lookup)" htmlFor="app-notes">
              <Textarea id="app-notes" rows={3} value={reviewerNotes} onChange={(e) => setReviewerNotes(e.target.value)} placeholder="Share reading check details, recital placement, or onboarding guidance..." />
            </FieldWrapper>

            {reviewStatus === 'accepted' && (
              <section className="border border-[#C2DFD2] rounded-lg p-4 space-y-3 bg-[#EFF7F3]">
                <h3 className="text-sm font-semibold text-[#173D35]">Account Setup</h3>
                {approveError && (
                  <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{approveError}</span>
                  </div>
                )}
                {approveResult ? (
                  <div className="space-y-3">
                    <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 space-y-2">
                      <p className="text-xs font-semibold text-[#173D35]">{approveResult.isNewAccount ? 'New account created' : 'Linked to existing account'} — activation link {approveResult.emailSent ? 'emailed to student' : 'ready to share'}:</p>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-xs font-mono break-all text-[#202923] bg-[#FFFFFF] border border-[#E7E9E3] rounded px-2 py-1.5">{approveResult.activationLink}</code>
                        <button type="button" onClick={() => void handleCopyLink()} className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2]">
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />{linkCopied ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <p className="text-xs text-[#737B75]">{approveResult.emailSent ? 'The activation link was also emailed to the student directly.' : 'Email could not be sent — share this link with the student via WhatsApp or another channel.'} The link expires in 7 days.</p>
                      {approveResult.emailSent
                        ? <p className="text-xs text-[#1E6B4B]">✓ Welcome email sent to {reviewApp.email}</p>
                        : <p className="text-xs text-[#B42318]">⚠ Email failed{approveResult.emailError ? `: ${approveResult.emailError}` : ' — deliver activation link manually.'}</p>
                      }
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-[#525D56]">Approving will create or link the student account for <strong className="text-[#202923]">{reviewApp.email}</strong> and generate a secure activation link.</p>
                    <Button type="button" size="sm" disabled={approving} onClick={() => void handleApprove()}>
                      {approving ? 'Creating account...' : 'Approve & Create Account'}
                    </Button>
                  </div>
                )}
              </section>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
              <Button variant="outline" size="sm" onClick={() => setReviewApp(null)}>Cancel</Button>
              <Button type="submit" size="sm" loading={submitting} disabled={submitting}>Save Decision</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';
import { ApplicationStatus, RegistrationApplication } from '@/types/domain';

function MockAdminRegistrationsPage() {
  const {
    applications,
    batches,
    enrollingBatches,
    waitlistRequests,
    updateApplicationStatusMock,
    setBatchStatusMock,
  } = useSabeel();

  const [activeTab, setActiveTab] = useState<'applications' | 'waitlist'>('applications');
  const [reviewApp, setReviewApp] = useState<RegistrationApplication | null>(null);
  const [status, setStatus] = useState<ApplicationStatus>('under_review');
  const [assignedBatchName, setAssignedBatchName] = useState('');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const openReviewModal = (app: RegistrationApplication) => {
    setReviewApp(app);
    setStatus(app.status);
    const preferred = batches.find((b) => b.id === app.preferredBatchId);
    setAssignedBatchName(app.assignedBatchName ?? preferred?.name ?? batches[0]?.name ?? '');
    setReviewerNotes(app.reviewerNotes ?? '');
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApp) return;
    updateApplicationStatusMock({
      applicationId: reviewApp.id,
      status,
      assignedBatchName: assignedBatchName.trim() || undefined,
      reviewerNotes: reviewerNotes.trim() || undefined,
    });
    setNotice(
      `Updated application ${reviewApp.referenceCode} (${reviewApp.fullName}) to "${status.replace('_', ' ')}".`
    );
    setReviewApp(null);
  };

  const columns: DataColumn<RegistrationApplication>[] = [
    {
      key: 'applicant',
      header: 'Applicant',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.fullName}</p>
          <p className="text-xs font-mono-tabular text-[#737B75]">
            {row.referenceCode} · {row.email}
          </p>
        </div>
      ),
    },
    {
      key: 'profile',
      header: 'Details & Time Zone',
      render: (row) => (
        <div className="text-xs text-[#525D56] space-y-0.5">
          <p>
            {row.country}
            {row.nationality ? ` (${row.nationality})` : ''} · {row.age ? `Age ${row.age}` : ''}
          </p>
          <p className="text-[#737B75]">{row.timeZone}</p>
        </div>
      ),
    },
    {
      key: 'recital',
      header: 'Reading & Recital Slot',
      render: (row) => (
        <div className="text-xs text-[#525D56] space-y-0.5">
          <p className="capitalize">{row.arabicReadingLevel.replaceAll('_', ' ')}</p>
          <p className="text-[#737B75]">
            {row.recitalGroupPreference
              ? GROUP_PREFERENCE_LABELS[row.recitalGroupPreference] ?? row.recitalGroupPreference
              : row.weeklyCommitmentHours}
          </p>
        </div>
      ),
    },
    {
      key: 'submitted',
      header: 'Submitted',
      render: (row) => (
        <span className="text-xs font-mono-tabular text-[#737B75]">{row.submittedAt}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Review',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openReviewModal(row)}>
          <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Review</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Admissions Queue · {applications.length} Applications · {waitlistRequests.length} Waitlist
          Requests
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Registration &amp; Admissions Window Management
        </h1>
        <p className="text-sm text-[#525D56]">
          Control whether public registration is open or closed, launch new cohorts such as Batch
          9, review applications, and monitor next-intake waitlist requests.
        </p>
      </div>

      {/* Live Registration Window Card */}
      <Card>
        <CardHeader
          title="Public Registration Window Status"
          subtitle="Automatically updates the public Home page, Header CTA, and /register page"
          action={
            <Link
              href="/admin/batches"
              className="text-xs font-medium text-[#173D35] hover:underline"
            >
              Launch New Batch (e.g. Batch 9)
            </Link>
          }
        />

        <div className="mt-4">
          {enrollingBatches.length > 0 ? (
            <div className="space-y-3">
              {enrollingBatches.map((b) => (
                <div
                  key={b.id}
                  className="bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B]">
                      <DoorOpen className="w-4 h-4" aria-hidden="true" />
                      <span>Public Registration Currently Open</span>
                    </div>
                    <p className="text-sm font-semibold text-[#202923]">
                      {b.code} — {b.name}
                    </p>
                    <p className="text-xs text-[#525D56]">
                      Deadline: {b.registrationDeadline ?? 'Open until full'} · Start: {b.startDate}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setBatchStatusMock(b.id, 'active');
                      setNotice(
                        `Closed registration for ${b.code}. The public /register page now displays the Closed & Waitlist view.`
                      );
                    }}
                  >
                    <DoorClosed className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Close {b.code} Registration</span>
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#B4690E]">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Public Registration Currently Closed</span>
                </div>
                <p className="text-sm font-semibold text-[#202923]">
                  Visitors to /register see the Closed Window notice and Next Cohort Waitlist form.
                </p>
              </div>
              <Link
                href="/admin/batches"
                className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] shrink-0"
              >
                Open New Batch Registration
              </Link>
            </div>
          )}
        </div>
      </Card>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Switch between Applications and Waitlist */}
      <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('applications')}
          className={`px-3.5 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'applications'
              ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
              : 'text-[#525D56] hover:text-[#202923]'
          }`}
        >
          Submitted Applications ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('waitlist')}
          className={`px-3.5 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'waitlist'
              ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
              : 'text-[#525D56] hover:text-[#202923]'
          }`}
        >
          Next Cohort Waitlist ({waitlistRequests.length})
        </button>
      </div>

      {activeTab === 'applications' ? (
        <DataTable
          data={applications}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search applicant, code, or country..."
          searchableText={(row) =>
            `${row.fullName} ${row.referenceCode} ${row.country} ${row.email}`
          }
          filterOptions={[
            { label: 'Submitted', value: 'submitted' },
            { label: 'Under Review', value: 'under_review' },
            { label: 'Reading Check', value: 'interview_scheduled' },
            { label: 'Accepted', value: 'accepted' },
            { label: 'Waitlisted', value: 'waitlisted' },
            { label: 'Declined', value: 'declined' },
          ]}
          filterValue={(row) => row.status}
        />
      ) : (
        <Card>
          <CardHeader
            title="Prospective Student Waitlist Requests"
            subtitle="Requests submitted while public registration was closed"
            action={<Bell className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
          />
          <div className="mt-4 divide-y divide-[#E7E9E3]">
            {waitlistRequests.map((w) => (
              <div
                key={w.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm"
              >
                <div className="space-y-0.5">
                  <p className="font-medium text-[#202923]">{w.fullName}</p>
                  <p className="text-xs text-[#525D56]">
                    {w.email} · {w.country} ({w.timeZone})
                  </p>
                  {w.notes && <p className="text-xs text-[#737B75]">{w.notes}</p>}
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium text-[#173D35]">{w.preferredLevel}</p>
                  <p className="font-mono-tabular text-[#737B75]">{w.submittedAt}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(reviewApp)}
        onClose={() => setReviewApp(null)}
        title={`Review Application — ${reviewApp?.referenceCode ?? ''}`}
        description={reviewApp ? `${reviewApp.fullName} · ${reviewApp.email}` : undefined}
      >
        {reviewApp && (
          <form onSubmit={handleSaveReview} className="space-y-4">
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2 text-xs text-[#525D56]">
              <p>
                <strong className="text-[#202923]">WhatsApp / Phone:</strong> {reviewApp.phone} ·{' '}
                <strong className="text-[#202923]">Country:</strong> {reviewApp.country}
              </p>
              <p>
                <strong className="text-[#202923]">Prior Mutoon Experience:</strong>{' '}
                {reviewApp.priorMutoonExperience || 'None noted'}
              </p>
              {reviewApp.motivation && (
                <p>
                  <strong className="text-[#202923]">Motivation:</strong> {reviewApp.motivation}
                </p>
              )}
              <p>
                <strong className="text-[#202923]">Covenants:</strong> Program Rules{' '}
                {reviewApp.agreedExpectations ? 'Accepted' : 'Pending'} · Sisters Privacy{' '}
                {reviewApp.agreedPrivacyCovenant ? 'Accepted' : 'Pending'}
              </p>
            </div>

            <FieldWrapper label="Application Decision" htmlFor="app-status" required>
              <Select
                id="app-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="interview_scheduled">Reading Check Scheduled</option>
                <option value="accepted">Accepted</option>
                <option value="waitlisted">Waitlisted</option>
                <option value="declined">Declined</option>
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Assigned Batch Label" htmlFor="app-batch">
              <Input
                id="app-batch"
                value={assignedBatchName}
                onChange={(e) => setAssignedBatchName(e.target.value)}
                placeholder="Level 1 — Batch 08 (Sisters Cohort)"
              />
            </FieldWrapper>

            <FieldWrapper label="Reviewer Notes (Visible on Status Lookup)" htmlFor="app-notes">
              <Textarea
                id="app-notes"
                rows={3}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="Share reading check details, recital placement, or onboarding guidance..."
              />
            </FieldWrapper>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
              <Button variant="outline" size="sm" onClick={() => setReviewApp(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save Decision
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default function AdminRegistrationsPage() {
  if (!isMock) return <RealAdminRegistrationsPage />;
  return <MockAdminRegistrationsPage />;
}
