'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  ClipboardCheck,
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

  const [reviewApp, setReviewApp] = useState<ApiRegistrationRow | null>(null);
  const [reviewStatus, setReviewStatus] = useState('under_review');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Student account creation state
  const [studentEmail, setStudentEmail] = useState('');
  const [studentFullName, setStudentFullName] = useState('');
  const [studentBatchId, setStudentBatchId] = useState('');
  const [studentTimeZone, setStudentTimeZone] = useState('');
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [studentCreateError, setStudentCreateError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  if (registrationsQ.isLoading || batchesQ.isLoading) {
    return <QuerySkeleton text="Loading registrations…" />;
  }
  if (registrationsQ.error) {
    return (
      <QueryError error={registrationsQ.error} onRetry={() => void registrationsQ.refetch()} />
    );
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }

  const registrations = registrationsQ.data ?? [];
  const batches = batchesQ.data ?? [];
  const enrollingBatches = batches.filter((b) => b.status === 'enrolling');

  const openReviewModal = (reg: ApiRegistrationRow) => {
    setReviewApp(reg);
    setReviewStatus(reg.status);
    setReviewerNotes(reg.reviewerNotes ?? '');
    setFormError(null);
    // Pre-fill student creation fields
    setStudentEmail(reg.email);
    setStudentFullName(reg.fullName);
    setStudentTimeZone(reg.timeZone ?? '');
    const firstActiveBatch = batches.find((b) => b.status === 'active' || b.status === 'enrolling');
    setStudentBatchId(firstActiveBatch?.id ?? '');
    setStudentCreateError(null);
    setTempPassword(null);
    setCreatingStudent(false);
  };

  const handleCloseRegistration = async (batch: ApiBatch) => {
    try {
      await apiFetch(`/api/admin/batches/${batch.id}`, {
        method: 'PATCH',
        body: { status: 'active' },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice(
        `Closed registration for ${batch.code}. The public /register page now displays the Closed & Waitlist view.`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to close registration.');
    }
  };

  const handleCreateStudent = async () => {
    if (!studentEmail.trim() || !studentFullName.trim() || !studentBatchId || !studentTimeZone.trim()) {
      setStudentCreateError('Email, full name, batch, and time zone are required.');
      return;
    }
    setCreatingStudent(true);
    setStudentCreateError(null);
    setTempPassword(null);
    try {
      const result = await apiFetch<{ tempPassword: string }>('/api/admin/students', {
        method: 'POST',
        body: {
          email: studentEmail.trim(),
          fullName: studentFullName.trim(),
          batchId: studentBatchId,
          timeZone: studentTimeZone.trim(),
        },
      });
      setTempPassword(result.tempPassword);
      setNotice(`Student account created for ${studentFullName.trim()}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create account.';
      if (msg.includes('409') || msg.toLowerCase().includes('already exists')) {
        setStudentCreateError('An account with this email already exists.');
      } else {
        setStudentCreateError(msg);
      }
    } finally {
      setCreatingStudent(false);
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
        body: {
          status: reviewStatus,
          reviewerNotes: reviewerNotes.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'registrations'] });
      setNotice(
        `Updated application ${reviewApp.referenceCode} (${reviewApp.fullName}) to "${reviewStatus.replace('_', ' ')}".`,
      );
      setReviewApp(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save decision.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<ApiRegistrationRow>[] = [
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
            {row.nationality ? ` (${row.nationality})` : ''}{' '}
            {row.age ? `· Age ${row.age}` : ''}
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
              ? (GROUP_PREFERENCE_LABELS[row.recitalGroupPreference] ??
                row.recitalGroupPreference)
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
          Admissions Queue · {registrations.length} Applications
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Registration &amp; Admissions Window Management
        </h1>
        <p className="text-sm text-[#525D56]">
          Control whether public registration is open or closed, review applications, and update
          application decisions.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Public Registration Window Status"
          subtitle="Automatically updates the public Home page, Header CTA, and /register page"
          action={
            <Link href="/admin/batches" className="text-xs font-medium text-[#173D35] hover:underline">
              Launch New Batch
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
                  <Button variant="outline" size="sm" onClick={() => void handleCloseRegistration(b)}>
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

      <DataTable
        data={registrations}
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

      <Modal
        open={Boolean(reviewApp)}
        onClose={() => setReviewApp(null)}
        title={`Review Application — ${reviewApp?.referenceCode ?? ''}`}
        description={reviewApp ? `${reviewApp.fullName} · ${reviewApp.email}` : undefined}
      >
        {reviewApp && (
          <form onSubmit={(e) => void handleSaveReview(e)} className="space-y-4">
            {formError && (
              <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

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
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value)}
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="interview_scheduled">Reading Check Scheduled</option>
                <option value="accepted">Accepted</option>
                <option value="waitlisted">Waitlisted</option>
                <option value="declined">Declined</option>
              </Select>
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

            {reviewStatus === 'accepted' && (
              <section className="border border-[#C2DFD2] rounded-lg p-4 space-y-3 bg-[#EFF7F3]">
                <h3 className="text-sm font-semibold text-[#173D35]">Create Student Account</h3>
                {studentCreateError && (
                  <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{studentCreateError}</span>
                  </div>
                )}
                {tempPassword ? (
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
                    <p className="text-xs font-semibold text-[#173D35]">Account created — share this securely:</p>
                    <p className="font-mono text-sm text-[#202923] select-all">{tempPassword}</p>
                    <p className="text-xs text-[#737B75]">Share this temporary password with the student privately.</p>
                  </div>
                ) : (
                  /* NOTE: no nested <form> — outer form already wraps this section.
                     Button is type="button" to avoid submitting the outer Save Decision form. */
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldWrapper label="Full Name" htmlFor="cs-name" required>
                        <Input id="cs-name" value={studentFullName} onChange={(e) => setStudentFullName(e.target.value)} placeholder="Student full name" />
                      </FieldWrapper>
                      <FieldWrapper label="Email" htmlFor="cs-email" required>
                        <Input id="cs-email" type="email" value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)} placeholder="student@example.com" />
                      </FieldWrapper>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FieldWrapper label="Batch" htmlFor="cs-batch" required>
                        <Select id="cs-batch" value={studentBatchId} onChange={(e) => setStudentBatchId(e.target.value)}>
                          <option value="">Select batch…</option>
                          {batches.filter((b) => b.status !== 'completed').map((b) => (
                            <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
                          ))}
                        </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Time Zone" htmlFor="cs-tz" required>
                        <Input id="cs-tz" value={studentTimeZone} onChange={(e) => setStudentTimeZone(e.target.value)} placeholder="Asia/Karachi (PKT UTC+5)" />
                      </FieldWrapper>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={creatingStudent}
                      onClick={() => void handleCreateStudent()}
                    >
                      {creatingStudent ? 'Creating…' : 'Create Student Account'}
                    </Button>
                  </div>
                )}
              </section>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
              <Button variant="outline" size="sm" onClick={() => setReviewApp(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                Save Decision
              </Button>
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
