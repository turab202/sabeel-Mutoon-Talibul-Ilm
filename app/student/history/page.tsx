'use client';

import React, { useState } from 'react';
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

export default function StudentSubmissionHistoryPage() {
  const { activeStudent, activeStudentBatch, submissions } = useSabeel();
  const [selectedSub, setSelectedSub] = useState<AudioSubmission | null>(null);

  const studentSubs = workspaceService
    .getStudentSubmissions(submissions, activeStudent.id)
    .slice()
    .sort((a, b) => {
      const da = getSubmissionDate(a) ?? a.assignedDate ?? '';
      const db = getSubmissionDate(b) ?? b.assignedDate ?? '';
      return db.localeCompare(da);
    });

  const categoryLabel = (cat: AudioSubmission['category']) =>
    cat === 'daily_thathbeet'
      ? 'Daily Thathbeet'
      : cat === 'new_memorization'
      ? 'New Memorization'
      : 'Weekly Thathbeet';

  const resubmitHref = (cat: AudioSubmission['category']) =>
    cat === 'daily_thathbeet'
      ? '/student/daily-thathbeet'
      : cat === 'new_memorization'
      ? '/student/new-memorization'
      : '/student/weekly-thathbeet';

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {activeStudentBatch.code} · {activeStudent.fullName}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Submission History &amp; Teacher Feedback
        </h1>
        <p className="text-sm text-[#525D56]">
          Review every recorded submission, listen back to your audio, and inspect teacher
          corrections across Daily Thathbeet, New Memorization, and Weekly Thathbeet.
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
              {(selectedSub.status === 'correction_needed' ||
                selectedSub.status === 'resubmission_required' ||
                selectedSub.status === 'draft' ||
                selectedSub.status === 'not_submitted') && (
                <Link
                  href={resubmitHref(selectedSub.category)}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium"
                >
                  Open Recorder &amp; Resubmit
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
                Teacher Feedback {selectedSub.reviewerName ? `(${selectedSub.reviewerName})` : ''}
              </p>
              <p className="text-sm text-[#202923] leading-relaxed">
                {selectedSub.teacherFeedback ??
                  'Your recording is in the teacher review queue. Feedback will appear here once reviewed.'}
              </p>
              {selectedSub.reviewedAt && (
                <p className="text-[11px] font-mono-tabular text-[#737B75] pt-1">
                  Reviewed at {selectedSub.reviewedAt}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
