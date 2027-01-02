'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, CheckCircle2, Mic } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  ACTIVE_MOCK_TODAY,
  formatShortDateLabel,
  getSubmissionDate,
  isWeeklyCompletedStatus,
  workspaceService,
} from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentAssignments } from '@/hooks/student/useStudentAssignments';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentSubmissions } from '@/hooks/student/useStudentSubmissions';
import type { ApiStudentAssignment, ApiSubmission } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

type RealFilter = 'all' | 'not_submitted' | 'submitted';

function categoryRoute(category: ApiStudentAssignment['category']): string {
  return category === 'daily_thathbeet'
    ? '/student/daily-thathbeet'
    : category === 'new_memorization'
    ? '/student/new-memorization'
    : '/student/weekly-thathbeet';
}

function realSubmissionDate(sub: ApiSubmission | undefined): string | null {
  if (!sub) return null;
  return sub.submissionDate ?? sub.submittedAt?.slice(0, 10) ?? null;
}

function RealSubmissionsHub({
  batchCode,
  weeklyAllowed,
  weekAssignments,
  submissions,
  selectedDate,
  onSelectDate,
}: {
  batchCode: string;
  weeklyAllowed: boolean;
  weekAssignments: ApiStudentAssignment[];
  submissions: ApiSubmission[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const [filter, setFilter] = useState<RealFilter>('all');
  const todayIso = new Date().toISOString().slice(0, 10);

  const dailyDates = useMemo(
    () =>
      Array.from(
        new Set(
          weekAssignments
            .filter((a) => a.category === 'daily_thathbeet')
            .map((a) => a.assignedDate)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [weekAssignments]
  );

  const dateScoped = useMemo(() => {
    const dailyForDay = weekAssignments.filter(
      (a) => a.category === 'daily_thathbeet' && a.assignedDate === selectedDate
    );
    const weeklyOnce = weekAssignments.filter((a) => a.cadence === 'weekly_once');
    return [...dailyForDay, ...weeklyOnce];
  }, [weekAssignments, selectedDate]);

  const enriched = useMemo(
    () =>
      dateScoped.map((a) => {
        const sub = submissions.find((s) => s.assignmentId === a.id);
        return {
          assignment: a,
          submission: sub,
          status: a.submissionStatus as 'not_submitted' | 'submitted',
        };
      }),
    [dateScoped, submissions]
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return enriched;
    return enriched.filter((item) => item.status === filter);
  }, [enriched, filter]);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Audio Submission Desk · {batchCode}</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Audio Submissions by Date
          </h1>
          <p className="text-sm text-[#525D56]">
            Select a study date to submit that day&apos;s Daily Thathbeet, or submit your
            once-weekly New Memorization and Weekly Thathbeet recordings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
          {dailyDates.length > 0 && (
            <select
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
              aria-label="Select study date"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
            >
              {dailyDates.map((dt) => (
                <option key={dt} value={dt}>
                  {formatShortDateLabel(dt)}
                  {dt === todayIso ? ' — Today' : ''}
                </option>
              ))}
            </select>
          )}

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'not_submitted', label: 'Not Submitted' },
                { id: 'submitted', label: 'Submitted' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
          <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>How to Submit Your Audio Recording</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#525D56]">
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">1. Pick Date &amp; Category</p>
            <p>
              Daily Thathbeet is recorded <strong className="text-[#173D35]">daily</strong> by
              date. New Memorization &amp; Weekly Thathbeet are submitted{' '}
              <strong className="text-[#173D35]">once per week</strong>.
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">2. Memorize Before Recording</p>
            <p>
              Study the portion photo, Arabic text, and Shaykh audio in Portion Packs first. On the
              recording page, the text stays hidden and locks during recording so you recite from
              memory.
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">3. Record or Upload</p>
            <p>
              Click <strong className="text-[#173D35]">Start Recording</strong> (live mic) and{' '}
              <strong className="text-[#173D35]">Stop Recording</strong>, or{' '}
              <strong className="text-[#173D35]">Upload Audio File</strong> (.mp3/.m4a/.wav).
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">4. Preview &amp; Submit</p>
            <p>
              Play back your audio clip to verify clarity, then click{' '}
              <strong className="text-[#173D35]">Submit Recording</strong> to send it to your
              teacher. Each assignment accepts one submission.
            </p>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assignments match this filter"
          description="Switch filter tabs or select another date above to view assignments for your batch."
        />
      ) : (
        <Card>
          <CardHeader
            title={`Submissions for ${formatShortDateLabel(selectedDate)} & Week Checkpoints (${filtered.length})`}
            subtitle={
              weeklyAllowed
                ? 'Daily Thathbeet (selected date) plus once-weekly New Memorization and Weekly Thathbeet.'
                : 'Daily Thathbeet (selected date) plus once-weekly New Memorization; Weekly Thathbeet is paused.'
            }
          />
          <div className="mt-4 divide-y divide-[#E7E9E3]">
            {filtered.map(({ assignment, submission, status }) => {
              const href = categoryRoute(assignment.category);
              const subDate = realSubmissionDate(submission);
              const weeklyDone = assignment.cadence === 'weekly_once' && status === 'submitted';

              return (
                <div
                  key={assignment.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#737B75] flex flex-wrap items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                      <span>
                        {assignment.category === 'daily_thathbeet'
                          ? `A. Daily Thathbeet · ${formatShortDateLabel(assignment.assignedDate)}`
                          : assignment.category === 'new_memorization'
                          ? 'B. New Memorization · Once in Week (Sun–Sat)'
                          : 'C. Weekly Thathbeet · Once in Week (Sun–Sat)'}
                      </span>
                      <span>· Due {assignment.dueDate}</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#202923]">
                      {assignment.title}
                    </h3>
                    <p className="text-xs text-[#525D56]">{assignment.portionLabel}</p>
                    {weeklyDone && subDate && (
                      <p className="text-xs text-[#1E6B4B] inline-flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Completed for week · Submitted on {subDate}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={status} />
                    <Link
                      href={href}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
                    >
                      <span>{weeklyDone ? 'View Submission' : 'Open Recorder'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function StudentSubmissionsHubPage() {
  const { activeStudent, activeStudentBatch, assignments, submissions } = useSabeel();
  const [filter, setFilter] = useState<'all' | 'not_submitted' | 'submitted' | 'accepted'>('all');
  const [selectedDate, setSelectedDate] = useState<string>(ACTIVE_MOCK_TODAY);

  const batchQ = useStudentBatch({ enabled: !isMock });
  const todayAssignmentsQ = useStudentAssignments({ enabled: !isMock });
  const currentWeekNumber = todayAssignmentsQ.data?.[0]?.weekNumber;
  // The fallback week query must differ from the today-only request: once that
  // request settles without a resolvable week number, ask the API for the
  // batch's latest published week instead of repeating the same filter.
  const todayResolved =
    !todayAssignmentsQ.isLoading && todayAssignmentsQ.data !== undefined;
  const weekAssignmentsQ = useStudentAssignments(
    currentWeekNumber !== undefined
      ? { week: currentWeekNumber, enabled: !isMock }
      : todayResolved
      ? { latestWeek: true, enabled: !isMock }
      : { enabled: false }
  );
  const submissionsQ = useStudentSubmissions({ enabled: !isMock });

  const batchAssignments = workspaceService.getStudentAssignments(
    assignments,
    activeStudentBatch
  );
  const studentSubs = workspaceService.getStudentSubmissions(submissions, activeStudent.id);
  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);

  const dailyDates = useMemo(
    () =>
      Array.from(
        new Set(
          batchAssignments
            .filter((a) => a.category === 'daily_thathbeet')
            .map((a) => a.assignedDate)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [batchAssignments]
  );

  // Organize into: Selected Date's Daily Thathbeet + This Week's Once-Weekly items (or All when filtering)
  const dateScopedAssignments = useMemo(() => {
    const dailyForDay = batchAssignments.filter(
      (a) => a.category === 'daily_thathbeet' && a.assignedDate === selectedDate
    );
    const weeklyOnce = batchAssignments.filter((a) => a.cadence === 'weekly_once');
    return [...dailyForDay, ...weeklyOnce];
  }, [batchAssignments, selectedDate]);

  const enriched = useMemo(() => {
    return dateScopedAssignments.map((a) => {
      const sub = studentSubs.find((s) => s.assignmentId === a.id);
      return { assignment: a, submission: sub, status: sub?.status ?? 'not_submitted' };
    });
  }, [dateScopedAssignments, studentSubs]);

  const filtered = useMemo(() => {
    if (filter === 'all') return enriched;
    if (filter === 'not_submitted') return enriched.filter((item) => item.status === 'not_submitted' || item.status === 'draft');
    if (filter === 'submitted') {
      return enriched.filter(
        (item) => item.status === 'submitted' || item.status === 'pending_review'
      );
    }
    return enriched.filter((item) => item.status === 'accepted');
  }, [enriched, filter]);

  if (!isMock) {
    const realError =
      batchQ.error ?? todayAssignmentsQ.error ?? weekAssignmentsQ.error ?? submissionsQ.error;
    if (realError) {
      return (
        <QueryError
          error={realError}
          onRetry={() => {
            void batchQ.refetch();
            void todayAssignmentsQ.refetch();
          }}
        />
      );
    }
    if (batchQ.isLoading || todayAssignmentsQ.isLoading || weekAssignmentsQ.isLoading) {
      return <QuerySkeleton text="Loading your submission desk…" />;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const realRows = weekAssignmentsQ.data ?? [];
    const realDailyDates = Array.from(
      new Set(
        realRows.filter((a) => a.category === 'daily_thathbeet').map((a) => a.assignedDate)
      )
    ).sort((a, b) => a.localeCompare(b));
    const effectiveDate = realDailyDates.includes(selectedDate)
      ? selectedDate
      : realDailyDates.includes(todayIso)
      ? todayIso
      : realDailyDates[0] ?? todayIso;
    return (
      <RealSubmissionsHub
        batchCode={batchQ.data?.code ?? ''}
        weeklyAllowed={batchQ.data?.weeklyThathbeetEnabled ?? false}
        weekAssignments={realRows}
        submissions={submissionsQ.data ?? []}
        selectedDate={effectiveDate}
        onSelectDate={setSelectedDate}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Audio Submission Desk · {activeStudentBatch.code}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Audio Submissions by Date
          </h1>
          <p className="text-sm text-[#525D56]">
            Select a study date to submit that day&apos;s Daily Thathbeet, or submit your
            once-weekly New Memorization and Weekly Thathbeet recordings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
          {dailyDates.length > 0 && (
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Select study date"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
            >
              {dailyDates.map((dt) => (
                <option key={dt} value={dt}>
                  {formatShortDateLabel(dt)}
                  {dt === ACTIVE_MOCK_TODAY ? ' — Today' : ''}
                </option>
              ))}
            </select>
          )}

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'not_submitted', label: 'Not Submitted' },
                { id: 'submitted', label: 'Submitted' },
                { id: 'accepted', label: 'Accepted' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
          <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>How to Submit Your Audio Recording</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-[#525D56]">
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">1. Pick Date &amp; Category</p>
            <p>
              Daily Thathbeet is recorded <strong className="text-[#173D35]">daily</strong> by
              date. New Memorization &amp; Weekly Thathbeet are submitted{' '}
              <strong className="text-[#173D35]">once per week</strong>.
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">2. Memorize Before Recording</p>
            <p>
              Study the portion photo, Arabic text, and Shaykh audio in Portion Packs first. On the
              recording page, the text stays hidden and locks during recording so you recite from
              memory.
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">3. Record or Upload</p>
            <p>
              Click <strong className="text-[#173D35]">Start Recording</strong> (live mic) and{' '}
              <strong className="text-[#173D35]">Stop Recording</strong>, or{' '}
              <strong className="text-[#173D35]">Upload Audio File</strong> (.mp3/.m4a/.wav).
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg p-3 space-y-1">
            <p className="font-semibold text-[#202923]">4. Preview &amp; Submit</p>
            <p>
              Play back your audio clip to verify clarity, then click{' '}
              <strong className="text-[#173D35]">Submit for Review</strong> to send it to your
              teacher.
            </p>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assignments match this filter"
          description="Switch filter tabs or select another date above to view assignments for your batch."
        />
      ) : (
        <Card>
          <CardHeader
            title={`Submissions for ${formatShortDateLabel(selectedDate)} & Week Checkpoints (${filtered.length})`}
            subtitle={
              weeklyAllowed
                ? 'Daily Thathbeet (selected date) plus once-weekly New Memorization and Weekly Thathbeet.'
                : 'Daily Thathbeet (selected date) plus once-weekly New Memorization; Weekly Thathbeet is paused.'
            }
          />
          <div className="mt-4 divide-y divide-[#E7E9E3]">
            {filtered.map(({ assignment, submission, status }) => {
              const href =
                assignment.category === 'daily_thathbeet'
                  ? '/student/daily-thathbeet'
                  : assignment.category === 'new_memorization'
                  ? '/student/new-memorization'
                  : '/student/weekly-thathbeet';

              const subDate = submission ? getSubmissionDate(submission) : null;
              const weeklyDone =
                assignment.cadence === 'weekly_once' && isWeeklyCompletedStatus(status);

              return (
                <div
                  key={assignment.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#737B75] flex flex-wrap items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                      <span>
                        {assignment.category === 'daily_thathbeet'
                          ? `A. Daily Thathbeet · ${formatShortDateLabel(assignment.assignedDate)}`
                          : assignment.category === 'new_memorization'
                          ? 'B. New Memorization · Once in Week (Sun–Sat)'
                          : 'C. Weekly Thathbeet · Once in Week (Sun–Sat)'}
                      </span>
                      <span>· Due {assignment.dueDate} ({assignment.timeZone})</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#202923]">
                      {assignment.title}
                    </h3>
                    <p className="text-xs text-[#525D56]">{assignment.portionLabel}</p>
                    {weeklyDone && subDate && (
                      <p className="text-xs text-[#1E6B4B] inline-flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Completed for week · Submitted on {subDate}</span>
                      </p>
                    )}
                    {submission?.teacherFeedback && (
                      <p className="text-xs text-[#B4690E] mt-1">
                        Feedback: {submission.teacherFeedback}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={status} />
                    <Link
                      href={href}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
                    >
                      <span>{weeklyDone ? 'View Submission' : 'Open Recorder'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
