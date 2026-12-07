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
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { ApplicationStatus, RegistrationApplication } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';

const GROUP_PREFERENCE_LABELS: Record<string, string> = {
  group_1: 'Group 1 · Sat 8:30 PM PKT',
  group_2: 'Group 2 · Sat 8:00 AM PKT',
  group_3: 'Group 3 · Sun 2:00 PM PKT',
};

export default function AdminRegistrationsPage() {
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
