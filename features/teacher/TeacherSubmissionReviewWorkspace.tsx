'use client';

import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, MessageSquareText, RotateCcw } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  formatShortDateLabel,
  getSubmissionDate,
} from '@/services/api/workspaceService';
import { AssignmentCategory, AudioSubmission, SubmissionStatus } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { TeacherSubmissionBreakdown } from '@/features/teacher/TeacherSubmissionBreakdown';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherSubmissions } from '@/hooks/teacher/useTeacherSubmissions';
import type { ApiTeacherSubmissionRow, ApiAssignmentCategory } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Shared props ─────────────────────────────────────────────────────────────

interface WorkspaceProps {
  fixedCategory?: AssignmentCategory;
  mode?: 'all' | 'feedback_followup';
  legacyReviewTools?: boolean;
  title: string;
  subtitle: string;
}

// ── Mock branch (byte-for-byte identical to the original component) ───────────

function MockSubmissionReviewWorkspace({
  fixedCategory,
  mode = 'all',
  legacyReviewTools = false,
  title,
  subtitle,
}: WorkspaceProps) {
  const {
    activeTeacher,
    batches,
    students,
    assignments,
    submissions,
    reviewSubmissionMock,
  } = useSabeel();

  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );
  const eligibleWeeklyBatchIds = useMemo(
    () =>
      new Set(
        assignedBatches
          .filter((batch) => batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0)
          .map((batch) => batch.id)
      ),
    [assignedBatches]
  );

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssignmentCategory>(
    fixedCategory ?? 'all'
  );
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'needs_review' | 'accepted' | 'submitted' | 'not_submitted'
  >('all');

  const [draftFeedback, setDraftFeedback] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const sub of submissions) {
      if (!activeTeacher.assignedBatchIds.includes(sub.batchId)) continue;
      if (sub.status === 'not_submitted') continue;
      const dt = getSubmissionDate(sub) ?? sub.assignedDate;
      if (dt) set.add(dt);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [submissions, activeTeacher.assignedBatchIds]);

  const filteredSubmissions = useMemo(() => {
    return submissions
      .filter((sub) => {
        if (!activeTeacher.assignedBatchIds.includes(sub.batchId)) return false;
        if (legacyReviewTools && (sub.status === 'not_submitted' || sub.status === 'draft')) return false;
        if (sub.category === 'weekly_thathbeet' && !eligibleWeeklyBatchIds.has(sub.batchId)) return false;
        if (batchFilter !== 'all' && sub.batchId !== batchFilter) return false;
        if (categoryFilter !== 'all' && sub.category !== categoryFilter) return false;

        const effectiveDate = getSubmissionDate(sub) ?? sub.assignedDate ?? '';
        if (dateFilter !== 'all' && effectiveDate !== dateFilter) return false;

        if (statusFilter === 'needs_review') {
          return sub.status === 'submitted' || sub.status === 'pending_review';
        }
        if (statusFilter === 'accepted') {
          return sub.status === 'accepted';
        }
        if (statusFilter === 'submitted') {
          return sub.status !== 'not_submitted' && sub.status !== 'draft';
        }
        if (statusFilter === 'not_submitted') return sub.status === 'not_submitted';
        return true;
      })
      .sort((a, b) => {
        const da = getSubmissionDate(a) ?? a.assignedDate ?? '';
        const db = getSubmissionDate(b) ?? b.assignedDate ?? '';
        if (da !== db) return db.localeCompare(da);
        return (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '');
      });
  }, [
    submissions,
    activeTeacher.assignedBatchIds,
    batchFilter,
    categoryFilter,
    dateFilter,
    statusFilter,
    legacyReviewTools,
    eligibleWeeklyBatchIds,
  ]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: AudioSubmission[] }[] = [];
    for (const sub of filteredSubmissions) {
      const dateKey = getSubmissionDate(sub) ?? sub.assignedDate ?? 'Undated';
      const existing = groups.find((g) => g.date === dateKey);
      if (existing) {
        existing.items.push(sub);
      } else {
        groups.push({ date: dateKey, items: [sub] });
      }
    }
    return groups;
  }, [filteredSubmissions]);

  const handleAction = (
    submissionId: string,
    status: Extract<
      SubmissionStatus,
      'pending_review' | 'accepted'
    >,
    defaultNote: string
  ) => {
    const note = (draftFeedback[submissionId] ?? '').trim() || defaultNote;
    reviewSubmissionMock({ submissionId, status, feedback: note });
    setSavedNoticeId(submissionId);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#737B75]">
              {legacyReviewTools ? 'Legacy Review Tools · Coordination Pending' : 'Submission Participation · Status Only'}
              {' · '}{assignedBatches.length} Assigned Batches
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">{title}</h1>
            <p className="text-sm text-[#525D56]">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter submissions by date"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
            >
              <option value="all">All Submission Dates</option>
              {availableDates.map((dt) => (
                <option key={dt} value={dt}>
                  {formatShortDateLabel(dt)}
                </option>
              ))}
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              aria-label="Filter by assigned batch"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
            >
              <option value="all">All Assigned Batches</option>
              {assignedBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.level}
                </option>
              ))}
            </select>

            {!fixedCategory && (
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'all' | AssignmentCategory)
                }
                aria-label="Filter by assignment category"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
              >
                <option value="all">All Categories</option>
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet">Weekly Thathbeet</option>
              </select>
            )}
          </div>
        </div>

        {legacyReviewTools && (
          <div role="note" className="border-l-4 border-[#C6A66B] bg-[#FAF8F2] px-4 py-3 text-xs text-[#525D56]">
            Individual audio review is not part of the confirmed teaching workflow. Memorization is checked during weekly live recitals. The legacy controls below remain available only pending program coordination.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] w-fit">
          {(legacyReviewTools
            ? [
                { id: 'all', label: 'All Records' },
                { id: 'needs_review', label: 'Awaiting Review' },
                { id: 'accepted', label: 'Accepted' },
              ] as const
            : [
                { id: 'all', label: 'All' },
                { id: 'submitted', label: 'Recorded' },
                { id: 'not_submitted', label: 'Not Submitted' },
              ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {legacyReviewTools && (
        <TeacherSubmissionBreakdown
          fixedCategory={fixedCategory}
          controlledBatchId={batchFilter}
          controlledDate={dateFilter !== 'all' ? dateFilter : undefined}
          compact
        />
      )}

      {filteredSubmissions.length === 0 ? (
        <EmptyState
          title="No participation records match these filters"
          description="Adjust the date, batch, category, or submission status filters."
        />
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.date} className="space-y-4">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {group.date === 'Undated'
                      ? 'Unscheduled Records'
                      : `${formatShortDateLabel(group.date)} · ${group.date}`}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular text-[#525D56]">
                  {group.items.length} submission{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-4">
                {group.items.map((sub) => {
                  const student = students.find((st) => st.id === sub.studentId);
                  const batch = batches.find((b) => b.id === sub.batchId);
                  const assignment = assignments.find((a) => a.id === sub.assignmentId);
                  const feedbackValue = draftFeedback[sub.id] ?? sub.teacherFeedback ?? '';
                  const participationStatus =
                    sub.status === 'not_submitted'
                      ? 'Not submitted'
                      : sub.status === 'draft'
                      ? 'Draft saved'
                      : 'Recorded';

                  return (
                    <React.Fragment key={sub.id}>
                      <div className="flex flex-col gap-2 border-b border-[#E7E9E3] py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202923]">
                            {student?.fullName ?? 'Student'} · {sub.portionLabel}
                          </p>
                          <p className="mt-1 text-xs text-[#737B75]">
                            {batch?.code ?? ''} · {sub.mutoonTitle} ·{' '}
                            {sub.category === 'daily_thathbeet'
                              ? 'Daily Thathbeet'
                              : sub.category === 'new_memorization'
                              ? 'New Memorization'
                              : 'Weekly Thathbeet'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                          <span className="text-xs text-[#525D56]">{participationStatus}</span>
                          <span className="text-xs font-mono-tabular text-[#737B75]">
                            {sub.submittedAt ?? 'No submission'}
                          </span>
                        </div>
                      </div>

                      {legacyReviewTools && (
                        <details className="rounded-lg border border-[#ECD5B4] bg-[#FAF8F2] px-4 py-3">
                          <summary className="cursor-pointer text-xs font-semibold text-[#8A5A18]">
                            Legacy individual-audio review controls · coordination pending
                          </summary>
                          <Card className="mt-3">
                            <CardHeader
                              title={`${student?.fullName ?? 'Student'} — ${sub.portionLabel}`}
                              subtitle={`${batch?.code ?? ''} · ${sub.mutoonTitle} · Submitted ${sub.submittedAt ?? group.date} · Attempt ${sub.attemptNumber}`}
                              action={<StatusBadge status={sub.status} />}
                            />

                            <div className="mt-5 space-y-4">
                              {assignment?.arabicExcerpt && (
                                <ArabicTextBlock
                                  title="Assigned Reference Text"
                                  sourceLabel={assignment.portionLabel}
                                  text={assignment.arabicExcerpt}
                                  size="sm"
                                />
                              )}

                              <AudioPlayer
                                title={`${student?.fullName ?? 'Student'} Audio Recording`}
                                subtitle={`Submitted ${sub.submittedAt ?? 'Draft'} · Source: ${sub.recordingSource === 'audio_upload' ? 'Audio Upload' : 'Browser Mic'}`}
                                durationSeconds={sub.durationSeconds || 90}
                                srcUrl={sub.audioUrl}
                              />

                              <FieldWrapper
                                label="Legacy teacher feedback"
                                htmlFor={`review-fb-${sub.id}`}
                                hint="Use only after the program confirms this workflow."
                              >
                                <Textarea
                                  id={`review-fb-${sub.id}`}
                                  rows={2}
                                  value={feedbackValue}
                                  onChange={(e) => {
                                    setSavedNoticeId(null);
                                    setDraftFeedback((prev) => ({ ...prev, [sub.id]: e.target.value }));
                                  }}
                                  placeholder="Legacy individual-audio feedback..."
                                />
                              </FieldWrapper>

                              <div className="flex flex-wrap items-center gap-2.5">
                                <Button size="sm" onClick={() => handleAction(sub.id, 'accepted', 'Recitation accurate and fluent. Accepted.')}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Accept</span>
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => handleAction(sub.id, 'pending_review', 'Marked in review by teacher.')}>
                                  Mark Pending Review
                                </Button>
                              </div>

                              {savedNoticeId === sub.id && (
                                <div className="flex items-center gap-2 rounded-lg border border-[#C2DFD2] bg-[#EFF7F3] px-3.5 py-2 text-xs font-medium text-[#1E6B4B]">
                                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  <span>Legacy review action saved.</span>
                                </div>
                              )}
                            </div>
                          </Card>
                        </details>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Real branch (live API data) ───────────────────────────────────────────────

function RealSubmissionReviewWorkspace({
  fixedCategory,
  mode = 'all',
  legacyReviewTools = false,
  title,
  subtitle,
}: WorkspaceProps) {
  const batchesQuery = useTeacherBatches();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssignmentCategory>(
    fixedCategory ?? 'all'
  );
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'needs_review' | 'accepted' | 'submitted' | 'not_submitted'
  >('all');

  // Map UI status filter to API status filter
  const apiStatus: 'all' | 'submitted' | 'not_submitted' | undefined =
    statusFilter === 'needs_review' ? 'submitted' :
    statusFilter === 'accepted'    ? 'submitted' :
    statusFilter === 'submitted'   ? 'submitted' :
    statusFilter === 'not_submitted' ? 'not_submitted' :
    undefined;

  const submissionsQuery = useTeacherSubmissions({
    batchId:   batchFilter !== 'all' ? batchFilter : undefined,
    category:  categoryFilter !== 'all' ? (categoryFilter as ApiAssignmentCategory) : undefined,
    date:      dateFilter !== 'all' ? dateFilter : undefined,
    status:    apiStatus,
  });

  const batches = batchesQuery.data ?? [];
  const allRows: ApiTeacherSubmissionRow[] = submissionsQuery.data ?? [];

  // Client-side filter: for 'needs_review' and 'accepted' the API returns all
  // 'submitted' rows; refine further here.
  const rows = useMemo(() => allRows.filter((row) => {
    if (statusFilter === 'needs_review') {
      return row.status === 'submitted' || row.status === 'pending_review';
    }
    if (statusFilter === 'accepted') {
      return row.status === 'accepted';
    }
    return true;
  }), [allRows, statusFilter]);

  // Build available dates from the fetched rows for the date dropdown
  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const row of allRows) {
      const dt = row.submissionDate ?? (row.submittedAt ? row.submittedAt.slice(0, 10) : null) ?? row.assignedDate;
      if (dt) set.add(dt);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allRows]);

  // Group by submission/assigned date
  const groupedByDate = useMemo(() => {
    const groups: { date: string; items: ApiTeacherSubmissionRow[] }[] = [];
    for (const row of rows) {
      const dateKey =
        row.submissionDate ??
        (row.submittedAt ? row.submittedAt.slice(0, 10) : null) ??
        row.assignedDate ??
        'Undated';
      const existing = groups.find((g) => g.date === dateKey);
      if (existing) {
        existing.items.push(row);
      } else {
        groups.push({ date: dateKey, items: [row] });
      }
    }
    // Sort groups newest first
    groups.sort((a, b) => {
      if (a.date === 'Undated') return 1;
      if (b.date === 'Undated') return -1;
      return b.date.localeCompare(a.date);
    });
    return groups;
  }, [rows]);

  if (batchesQuery.isLoading || submissionsQuery.isLoading) {
    return <QuerySkeleton text="Loading submission records…" />;
  }
  if (batchesQuery.error) {
    return (
      <QueryError
        error={batchesQuery.error}
        onRetry={() => batchesQuery.refetch()}
      />
    );
  }
  if (submissionsQuery.error) {
    return (
      <QueryError
        error={submissionsQuery.error}
        onRetry={() => submissionsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#737B75]">
              {legacyReviewTools ? 'Legacy Review Tools · Coordination Pending' : 'Submission Participation · Status Only'}
              {' · '}{batches.length} Assigned Batches
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">{title}</h1>
            <p className="text-sm text-[#525D56]">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter submissions by date"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
            >
              <option value="all">All Submission Dates</option>
              {availableDates.map((dt) => (
                <option key={dt} value={dt}>
                  {formatShortDateLabel(dt)}
                </option>
              ))}
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              aria-label="Filter by assigned batch"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
            >
              <option value="all">All Assigned Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.level}
                </option>
              ))}
            </select>

            {!fixedCategory && (
              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'all' | AssignmentCategory)
                }
                aria-label="Filter by assignment category"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
              >
                <option value="all">All Categories</option>
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet">Weekly Thathbeet</option>
              </select>
            )}
          </div>
        </div>

        {legacyReviewTools && (
          <div role="note" className="border-l-4 border-[#C6A66B] bg-[#FAF8F2] px-4 py-3 text-xs text-[#525D56]">
            Individual audio review is not part of the confirmed teaching workflow. Memorization is checked during weekly live recitals. The legacy controls below remain available only pending program coordination.
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] w-fit">
          {(legacyReviewTools
            ? [
                { id: 'all', label: 'All Records' },
                { id: 'needs_review', label: 'Awaiting Review' },
                { id: 'accepted', label: 'Accepted' },
              ] as const
            : [
                { id: 'all', label: 'All' },
                { id: 'submitted', label: 'Recorded' },
                { id: 'not_submitted', label: 'Not Submitted' },
              ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {legacyReviewTools && (
        // real mode: TeacherSubmissionBreakdown omitted — depends on mock store; coordination pending
        null
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="No participation records match these filters"
          description="Adjust the date, batch, category, or submission status filters."
        />
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.date} className="space-y-4">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
                  <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {group.date === 'Undated'
                      ? 'Unscheduled Records'
                      : `${formatShortDateLabel(group.date)} · ${group.date}`}
                  </span>
                </div>
                <span className="text-xs font-mono-tabular text-[#525D56]">
                  {group.items.length} submission{group.items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-4">
                {group.items.map((row) => {
                  const participationStatus =
                    row.status === 'not_submitted'
                      ? 'Not submitted'
                      : row.status === 'draft'
                      ? 'Draft saved'
                      : 'Recorded';

                  return (
                    <React.Fragment key={row.id}>
                      <div className="flex flex-col gap-2 border-b border-[#E7E9E3] py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202923]">
                            {row.studentFullName} · {row.portionLabel}
                          </p>
                          <p className="mt-1 text-xs text-[#737B75]">
                            {row.batchCode} · {row.mutoonTitle} ·{' '}
                            {row.category === 'daily_thathbeet'
                              ? 'Daily Thathbeet'
                              : row.category === 'new_memorization'
                              ? 'New Memorization'
                              : 'Weekly Thathbeet'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                          <span className="text-xs text-[#525D56]">{participationStatus}</span>
                          <span className="text-xs font-mono-tabular text-[#737B75]">
                            {row.submittedAt ?? 'No submission'}
                          </span>
                        </div>
                      </div>

                      {legacyReviewTools && (
                        <div className="rounded-lg border border-[#ECD5B4] bg-[#FAF8F2] px-4 py-3">
                          <p className="text-xs font-semibold text-[#8A5A18]">
                            Legacy individual-audio review controls · coordination pending
                          </p>
                          {/* real mode: Accept/Mark-Pending-Review buttons omitted — workflow coordination pending */}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Public export — dispatches on isMock ──────────────────────────────────────

export function TeacherSubmissionReviewWorkspace(props: WorkspaceProps) {
  if (!isMock) return <RealSubmissionReviewWorkspace {...props} />;
  return <MockSubmissionReviewWorkspace {...props} />;
}
