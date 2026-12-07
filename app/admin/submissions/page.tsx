'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Headphones } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { formatShortDateLabel, getSubmissionDate } from '@/services/api/workspaceService';
import { AssignmentCategory, AudioSubmission, SubmissionStatus } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Select, Textarea } from '@/components/ui/Input';

const CATEGORY_LABELS: Record<AssignmentCategory, string> = {
  daily_thathbeet: 'Daily Thathbeet',
  new_memorization: 'New Memorization',
  weekly_thathbeet: 'Weekly Thathbeet',
};

export default function AdminSubmissionsPage() {
  const { batches, students, assignments, submissions, reviewSubmissionMock } = useSabeel();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssignmentCategory>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const [reviewing, setReviewing] = useState<AudioSubmission | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    'pending_review' | 'accepted' | 'correction_needed' | 'resubmission_required'
  >('accepted');
  const [feedback, setFeedback] = useState('');

  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const s of submissions) {
      const dt = getSubmissionDate(s) ?? s.assignedDate;
      if (dt) set.add(dt);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [submissions]);

  const filtered = useMemo(() => {
    return submissions
      .filter((s) => {
        if (batchFilter !== 'all' && s.batchId !== batchFilter) return false;
        if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        const dt = getSubmissionDate(s) ?? s.assignedDate ?? '';
        if (dateFilter !== 'all' && dt !== dateFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const da = getSubmissionDate(a) ?? a.assignedDate ?? '';
        const db = getSubmissionDate(b) ?? b.assignedDate ?? '';
        return db.localeCompare(da);
      });
  }, [submissions, batchFilter, categoryFilter, dateFilter, statusFilter]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: AudioSubmission[] }[] = [];
    for (const s of filtered) {
      const key = getSubmissionDate(s) ?? s.assignedDate ?? 'Pending / Undated';
      const existing = groups.find((g) => g.date === key);
      if (existing) existing.items.push(s);
      else groups.push({ date: key, items: [s] });
    }
    return groups;
  }, [filtered]);

  const openReviewModal = (sub: AudioSubmission) => {
    setReviewing(sub);
    setReviewStatus(
      sub.status === 'accepted' ||
        sub.status === 'correction_needed' ||
        sub.status === 'resubmission_required'
        ? sub.status
        : 'accepted'
    );
    setFeedback(sub.teacherFeedback ?? '');
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    reviewSubmissionMock({
      submissionId: reviewing.id,
      status: reviewStatus,
      feedback: feedback.trim() || 'Reviewed by Sabeelun Najaah supervision.',
    });
    setNotice(`Updated review status for ${reviewing.portionLabel}.`);
    setReviewing(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Quality Oversight · {submissions.length} Monitored Recordings
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Student Submission Monitoring
        </h1>
        <p className="text-sm text-[#525D56]">
          Audit student recitation recordings across all cohorts, inspect RTL reference text, and
          intervene on pending or flagged submissions.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter submissions by batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.level}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | AssignmentCategory)}
            aria-label="Filter submissions by category"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
          >
            <option value="all">All Categories</option>
            <option value="daily_thathbeet">Daily Thathbeet</option>
            <option value="new_memorization">New Memorization</option>
            <option value="weekly_thathbeet">Weekly Thathbeet</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter submissions by date"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Dates</option>
            {availableDates.map((dt) => (
              <option key={dt} value={dt}>
                {formatShortDateLabel(dt)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter submissions by status"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="pending_review">Pending Review</option>
            <option value="accepted">Accepted</option>
            <option value="correction_needed">Correction Needed</option>
            <option value="resubmission_required">Resubmission Required</option>
          </select>
        </div>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {filtered.length} submission(s)
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No submissions match the selected filters"
          description="Try clearing the date, batch, category, or status filter."
        />
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.date} className="space-y-3">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {group.date === 'Pending / Undated'
                      ? group.date
                      : `${formatShortDateLabel(group.date)} · ${group.date}`}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular text-[#525D56]">
                  {group.items.length} submission{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-4">
                {group.items.map((sub) => {
                  const st = students.find((s) => s.id === sub.studentId);
                  const batch = batches.find((b) => b.id === sub.batchId);
                  const assignment = assignments.find((a) => a.id === sub.assignmentId);

                  return (
                    <Card key={sub.id}>
                      <CardHeader
                        title={`${st?.fullName ?? 'Student'} — ${sub.portionLabel}`}
                        subtitle={`${batch?.code ?? ''} · ${CATEGORY_LABELS[sub.category]} · ${sub.mutoonTitle} · Attempt #${sub.attemptNumber}`}
                        action={<StatusBadge status={sub.status} />}
                      />

                      <div className="mt-4 space-y-4">
                        <AudioPlayer
                          title={sub.portionLabel}
                          subtitle={
                            sub.submittedAt
                              ? `Submitted ${sub.submittedAt} (${sub.recordingSource.replace('_', ' ')})`
                              : 'Not submitted yet'
                          }
                          durationSeconds={sub.durationSeconds || 120}
                          srcUrl={sub.audioUrl}
                        />

                        {assignment?.arabicExcerpt && (
                          <ArabicTextBlock
                            title="Assigned Reference Matn"
                            text={assignment.arabicExcerpt}
                            size="sm"
                          />
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E9E3]">
                          <p className="text-xs text-[#525D56]">
                            {sub.teacherFeedback
                              ? `Reviewer (${sub.reviewerName ?? 'Staff'}): ${sub.teacherFeedback}`
                              : 'Awaiting teacher review feedback.'}
                          </p>
                          <Button variant="outline" size="sm" onClick={() => openReviewModal(sub)}>
                            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Review / Override</span>
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title="Review Audio Submission"
        description={reviewing ? `${reviewing.mutoonTitle} · ${reviewing.portionLabel}` : undefined}
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          <FieldWrapper label="Review Decision" htmlFor="asub-status" required>
            <Select
              id="asub-status"
              value={reviewStatus}
              onChange={(e) =>
                setReviewStatus(
                  e.target.value as Extract<
                    SubmissionStatus,
                    'pending_review' | 'accepted' | 'correction_needed' | 'resubmission_required'
                  >
                )
              }
            >
              <option value="accepted">Accepted</option>
              <option value="correction_needed">Correction Needed</option>
              <option value="resubmission_required">Resubmission Required</option>
              <option value="pending_review">Pending Review</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Supervisor Feedback" htmlFor="asub-fb" required>
            <Textarea
              id="asub-fb"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Note pronunciation, Harakaat, or fluency feedback for the student..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setReviewing(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
