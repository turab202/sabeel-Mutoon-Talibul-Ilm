'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  formatShortDateLabel,
  getSubmissionDate,
  workspaceService,
} from '@/services/api/workspaceService';
import { AudioSubmission } from '@/types/domain';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentProfile } from '@/hooks/student/useStudentProfile';
import { useStudentSubmissions } from '@/hooks/student/useStudentSubmissions';
import { num, type ApiSubmission } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function categoryLabel(category: ApiSubmission['category']) {
  return category === 'daily_thathbeet'
    ? 'Daily Thathbeet'
    : category === 'new_memorization'
    ? 'New Memorization'
    : 'Weekly Thathbeet';
}

function resubmitHref(category: ApiSubmission['category']) {
  return category === 'daily_thathbeet'
    ? '/student/daily-thathbeet'
    : category === 'new_memorization'
    ? '/student/new-memorization'
    : '/student/weekly-thathbeet';
}

function realSubmissionDate(sub: ApiSubmission): string | null {
  return sub.submissionDate ?? sub.submittedAt?.slice(0, 10) ?? null;
}

function RealSubmissionHistory({
  batchCode,
  studentName,
  submissions,
}: {
  batchCode: string;
  studentName: string;
  submissions: ApiSubmission[];
}) {
  const [selectedSub, setSelectedSub] = useState<ApiSubmission | null>(null);

  const sorted = useMemo(
    () =>
      [...submissions].sort((a, b) => {
        const da = realSubmissionDate(a) ?? a.assignedDate ?? '';
        const db = realSubmissionDate(b) ?? b.assignedDate ?? '';
        return db.localeCompare(da);
      }),
    [submissions]
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {batchCode} · {studentName}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Submission History
        </h1>
        <p className="text-sm text-[#525D56]">
          Review every recorded submission, listen back to your audio, and view submission
          history across Daily Thathbeet, New Memorization, and Weekly Thathbeet.
        </p>
      </div>

      <DataTable
        data={sorted}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by Mutoon, portion, or status..."
        searchableText={(r) => `${r.mutoonTitle} ${r.portionLabel} ${r.status}`}
        filterOptions={[
          { label: 'Daily Thathbeet', value: 'daily_thathbeet' },
          { label: 'New Memorization', value: 'new_memorization' },
          { label: 'Weekly Thathbeet', value: 'weekly_thathbeet' },
        ]}
        filterValue={(r) => r.category}
        columns={[
          {
            key: 'mutoon',
            header: 'Mutoon & Portion',
            render: (r) => (
              <div>
                <p className="font-medium text-[#202923]">{r.mutoonTitle}</p>
                <p className="text-xs text-[#737B75]">{r.portionLabel}</p>
              </div>
            ),
          },
          {
            key: 'category',
            header: 'Category',
            render: (r) => <span className="text-xs text-[#525D56]">{categoryLabel(r.category)}</span>,
          },
          {
            key: 'mark',
            header: 'Recorded Mark',
            render: (r) => (
              <span className="font-mono-tabular text-xs font-medium text-[#173D35]">
                {num(r.mark)} / 1
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: 'submittedAt',
            header: 'Study & Submitted Date',
            align: 'right',
            render: (r) => {
              const subDate = realSubmissionDate(r);
              return (
                <div className="text-right">
                  <p className="font-mono-tabular text-xs font-medium text-[#202923]">
                    {subDate ? formatShortDateLabel(subDate) : 'Pending'}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#737B75]">
                    {r.submittedAt ?? (r.assignedDate ? `Scheduled ${r.assignedDate}` : '—')}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'actions',
            header: 'Details',
            align: 'right',
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelectedSub(r)}>
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedSub)}
        onClose={() => setSelectedSub(null)}
        title={selectedSub ? `${selectedSub.mutoonTitle} — ${selectedSub.portionLabel}` : ''}
        description={
          selectedSub
            ? `${categoryLabel(selectedSub.category)} · Attempt ${selectedSub.attemptNumber}`
            : undefined
        }
        footer={
          selectedSub ? (
            <Button variant="outline" size="sm" onClick={() => setSelectedSub(null)}>
              Close
            </Button>
          ) : undefined
        }
      >
        {selectedSub && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedSub.status} />
              <span className="text-xs font-mono-tabular text-[#737B75]">
                Submitted: {selectedSub.submittedAt ?? 'Not submitted'}
              </span>
            </div>

            {selectedSub.durationSeconds > 0 && (
              <AudioPlayer
                title={`${selectedSub.mutoonTitle} (${selectedSub.portionLabel})`}
                subtitle={
                  selectedSub.recordingSource === 'audio_upload'
                    ? 'Uploaded audio recording'
                    : 'Browser microphone recording'
                }
                durationSeconds={selectedSub.durationSeconds}
              />
            )}

            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#173D35]">
                Submission Record
              </p>
              <p className="text-sm text-[#202923] leading-relaxed">
                Submission counted for participation. Recorded mark: {num(selectedSub.mark)} ·
                Due {selectedSub.dueDate}. Resubmission is not allowed for completed assignments.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function StudentSubmissionHistoryPage() {
  const { activeStudent, activeStudentBatch, submissions } = useSabeel();
  const [selectedSub, setSelectedSub] = useState<AudioSubmission | null>(null);

  const batchQ = useStudentBatch({ enabled: !isMock });
  const profileQ = useStudentProfile({ enabled: !isMock });
  const submissionsQ = useStudentSubmissions({ enabled: !isMock });

  const studentSubs = workspaceService
    .getStudentSubmissions(submissions, activeStudent.id)
    .slice()
    .sort((a, b) => {
      const da = getSubmissionDate(a) ?? a.assignedDate ?? '';
      const db = getSubmissionDate(b) ?? b.assignedDate ?? '';
      return db.localeCompare(da);
    });

  const resubmitHrefMock = (cat: AudioSubmission['category']) =>
    cat === 'daily_thathbeet'
      ? '/student/daily-thathbeet'
      : cat === 'new_memorization'
      ? '/student/new-memorization'
      : '/student/weekly-thathbeet';

  if (!isMock) {
    const realError = batchQ.error ?? profileQ.error ?? submissionsQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void submissionsQ.refetch()} />;
    }
    if (batchQ.isLoading || profileQ.isLoading || submissionsQ.isLoading) {
      return <QuerySkeleton text="Loading your submission history…" />;
    }
    return (
      <RealSubmissionHistory
        batchCode={batchQ.data?.code ?? ''}
        studentName={profileQ.data?.fullName ?? 'Student'}
        submissions={submissionsQ.data ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {activeStudentBatch.code} · {activeStudent.fullName}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Submission History
        </h1>
        <p className="text-sm text-[#525D56]">
          Review every recorded submission, listen back to your audio, and view submission
          history across Daily Thathbeet, New Memorization, and Weekly Thathbeet.
        </p>
      </div>

      <DataTable
        data={studentSubs}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by Mutoon, portion, or feedback..."
        searchableText={(r) =>
          `${r.mutoonTitle} ${r.portionLabel} ${r.status} ${r.teacherFeedback ?? ''}`
        }
        filterOptions={[
          { label: 'Daily Thathbeet', value: 'daily_thathbeet' },
          { label: 'New Memorization', value: 'new_memorization' },
          { label: 'Weekly Thathbeet', value: 'weekly_thathbeet' },
        ]}
        filterValue={(r) => r.category}
        columns={[
          {
            key: 'mutoon',
            header: 'Mutoon & Portion',
            render: (r) => (
              <div>
                <p className="font-medium text-[#202923]">{r.mutoonTitle}</p>
                <p className="text-xs text-[#737B75]">{r.portionLabel}</p>
              </div>
            ),
          },
          {
            key: 'category',
            header: 'Category',
            render: (r) => <span className="text-xs text-[#525D56]">{categoryLabel(r.category)}</span>,
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: 'feedback',
            header: 'Teacher Notes',
            render: (r) => (
              <span className="text-xs text-[#525D56] line-clamp-2 max-w-xs">
                {r.teacherFeedback ?? 'No feedback recorded yet'}
              </span>
            ),
          },
          {
            key: 'submittedAt',
            header: 'Study & Submitted Date',
            align: 'right',
            render: (r) => {
              const subDate = getSubmissionDate(r);
              return (
                <div className="text-right">
                  <p className="font-mono-tabular text-xs font-medium text-[#202923]">
                    {subDate ? formatShortDateLabel(subDate) : 'Pending'}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#737B75]">
                    {r.submittedAt ?? (r.assignedDate ? `Scheduled ${r.assignedDate}` : '—')}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'actions',
            header: 'Details',
            align: 'right',
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelectedSub(r)}>
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedSub)}
        onClose={() => setSelectedSub(null)}
        title={selectedSub ? `${selectedSub.mutoonTitle} — ${selectedSub.portionLabel}` : ''}
        description={
          selectedSub
            ? `${categoryLabel(selectedSub.category)} · Attempt ${selectedSub.attemptNumber}`
            : undefined
        }
        footer={
          selectedSub && (
            <>
              {(selectedSub.status === 'draft' ||
                selectedSub.status === 'not_submitted') && (
                <Link
                  href={resubmitHrefMock(selectedSub.category)}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium"
                >
                  Open Recorder
                </Link>
              )}
              <Button variant="outline" size="sm" onClick={() => setSelectedSub(null)}>
                Close
              </Button>
            </>
          )
        }
      >
        {selectedSub && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <StatusBadge status={selectedSub.status} />
              <span className="text-xs font-mono-tabular text-[#737B75]">
                Submitted: {selectedSub.submittedAt ?? 'Not submitted'}
              </span>
            </div>

            {selectedSub.durationSeconds > 0 && (
              <AudioPlayer
                title={`${selectedSub.mutoonTitle} (${selectedSub.portionLabel})`}
                subtitle={
                  selectedSub.recordingSource === 'audio_upload'
                    ? 'Uploaded audio recording'
                    : 'Browser microphone recording'
                }
                durationSeconds={selectedSub.durationSeconds}
                srcUrl={selectedSub.audioUrl}
              />
            )}

            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#173D35]">
                Submission Record
              </p>
              <p className="text-sm text-[#202923] leading-relaxed">
                {selectedSub.teacherFeedback ?? 'Submission counted for participation.'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
