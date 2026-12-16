'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Clock, Headphones } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  ACTIVE_MOCK_TODAY,
  formatShortDateLabel,
  getSubmissionDate,
  isSubmittedStatus,
  isWeeklyCompletedStatus,
  workspaceService,
} from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentAssignments } from '@/hooks/student/useStudentAssignments';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentMutoon } from '@/hooks/student/useStudentMutoon';
import { useStudentSchedule } from '@/hooks/student/useStudentSchedule';
import { useStudentSubmissions } from '@/hooks/student/useStudentSubmissions';
import type { ApiScheduleEntry, ApiStudentAssignment, ApiSubmission } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function realSubmissionDate(sub: ApiSubmission | undefined): string | null {
  if (!sub) return null;
  return sub.submissionDate ?? sub.submittedAt?.slice(0, 10) ?? null;
}

function RealScheduleView({
  batchCode,
  batchTimeZone,
  weeklyAllowed,
  currentMatnTitle,
  schedules,
  weekAssignments,
  submissions,
}: {
  batchCode: string;
  batchTimeZone: string;
  weeklyAllowed: boolean;
  currentMatnTitle: string | null;
  schedules: ApiScheduleEntry[];
  weekAssignments: ApiStudentAssignment[];
  submissions: ApiSubmission[];
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [selectedWeek, setSelectedWeek] = useState<'all' | number>('all');

  const visibleSchedules = useMemo(() => {
    if (selectedWeek === 'all') return schedules;
    return schedules.filter((s) => s.weekNumber === selectedWeek);
  }, [schedules, selectedWeek]);

  const dailyAssignments = useMemo(
    () =>
      weekAssignments
        .filter((a) => a.category === 'daily_thathbeet')
        .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate)),
    [weekAssignments]
  );
  const newMemAssignment = weekAssignments.find((a) => a.category === 'new_memorization');
  const weeklyAssignment = weeklyAllowed
    ? weekAssignments.find((a) => a.category === 'weekly_thathbeet')
    : undefined;
  const todayDaily =
    dailyAssignments.find((a) => a.assignedDate === todayIso) ?? dailyAssignments[0];
  const todaySubmitted = todayDaily?.submissionStatus === 'submitted';
  const dailyCompletedCount = dailyAssignments.filter(
    (a) => a.submissionStatus === 'submitted'
  ).length;
  const newMemDone = newMemAssignment?.submissionStatus === 'submitted';
  const newMemSub = submissions.find((s) => s.assignmentId === newMemAssignment?.id);
  const weeklyDone = weeklyAssignment?.submissionStatus === 'submitted';
  const weeklySub = submissions.find((s) => s.assignmentId === weeklyAssignment?.id);

  const activeWeekNum =
    visibleSchedules[0]?.weekNumber ?? dailyAssignments[0]?.weekNumber ?? 1;
  const weekRangeLabel =
    visibleSchedules.length >= 2
      ? `${formatShortDateLabel(visibleSchedules[0].date)} – ${formatShortDateLabel(
          visibleSchedules[visibleSchedules.length - 1].date
        )}`
      : visibleSchedules[0]?.date ?? 'Current Week';

  const weeks = Array.from(new Set(schedules.map((s) => s.weekNumber)));

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            {batchCode} · {currentMatnTitle ?? 'Active Mutoon'} · Week {activeWeekNum} ({weekRangeLabel})
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Study Schedule &amp; Date-Based Checkpoints
          </h1>
          <p className="text-sm text-[#525D56]">
            Daily Thathbeet is submitted every day ({batchTimeZone}). New Memorization and Weekly
            Thathbeet are submitted <strong className="text-[#202923]">once per week</strong> —
            completing them on any day marks the whole week complete.
          </p>
        </div>

        {weeks.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
            <button
              type="button"
              onClick={() => setSelectedWeek('all')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedWeek === 'all'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              All Weeks
            </button>
            {weeks.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setSelectedWeek(wk)}
                className={`px-3 py-1.5 rounded text-xs font-medium font-mono-tabular cursor-pointer transition-colors ${
                  selectedWeek === wk
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                Week {wk}
              </button>
            ))}
          </div>
        )}
      </header>

      <Card>
        <CardHeader
          title={`Week ${activeWeekNum} Submission Cadence`}
          subtitle="Today's Daily Thathbeet plus once-weekly checkpoints due Saturday 11:59 PM"
        />
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#173D35]">
                  Daily Thathbeet · Everyday
                </span>
                <StatusBadge status={todayDaily?.submissionStatus ?? 'not_submitted'} />
              </div>
              <p className="text-sm font-semibold text-[#202923]">
                {todayDaily?.portionLabel ?? 'Daily Revision'}
              </p>
              <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular">
                  Today: {formatShortDateLabel(todayIso)} · {dailyCompletedCount}/
                  {Math.max(dailyAssignments.length, 7)} days submitted
                </span>
              </p>
            </div>
            <Link
              href="/student/daily-thathbeet"
              className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
            >
              Open Daily Calendar &amp; Submit
            </Link>
          </div>

          {newMemAssignment && (
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#173D35]">
                    New Memorization · Once in Week
                  </span>
                  <StatusBadge status={newMemAssignment.submissionStatus} />
                </div>
                <p className="text-sm font-semibold text-[#202923]">
                  {newMemAssignment.portionLabel}
                </p>
                {newMemDone && realSubmissionDate(newMemSub) ? (
                  <p className="text-xs text-[#1E6B4B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Completed for Week {activeWeekNum} (submitted{' '}
                      <span className="font-mono-tabular">
                        {realSubmissionDate(newMemSub)}
                      </span>
                      )
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono-tabular">
                      Submit once Sun–Sat · Due {newMemAssignment.dueDate}
                    </span>
                  </p>
                )}
              </div>
              <Link
                href="/student/new-memorization"
                className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                {newMemDone ? 'View Weekly Submission' : 'Submit Once This Week'}
              </Link>
            </div>
          )}

          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
            {weeklyAllowed && weeklyAssignment ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#173D35]">
                      Weekly Thathbeet · Once in Week
                    </span>
                    <StatusBadge status={weeklyAssignment.submissionStatus} />
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">
                    {weeklyAssignment.portionLabel}
                  </p>
                  {weeklyDone && realSubmissionDate(weeklySub) ? (
                    <p className="text-xs text-[#1E6B4B] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Completed for Week {activeWeekNum} (submitted{' '}
                        <span className="font-mono-tabular">
                          {realSubmissionDate(weeklySub)}
                        </span>
                        )
                      </span>
                    </p>
                  ) : (
                    <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">
                        Submit once Sun–Sat · Due {weeklyAssignment.dueDate}
                      </span>
                    </p>
                  )}
                </div>
                <Link
                  href="/student/weekly-thathbeet"
                  className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                >
                  {weeklyDone ? 'View Weekly Submission' : 'Submit Full Recording'}
                </Link>
              </>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#737B75]">
                  Weekly Thathbeet · Completed Mutoon Only
                </span>
                <p className="text-sm font-semibold text-[#202923]">Not Active for {batchCode}</p>
                <p className="text-xs text-[#525D56]">
                  Weekly Thathbeet opens once your batch completes its first Mutoon book.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      <DataTable
        data={visibleSchedules}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by date, day, or portion..."
        searchableText={(r) =>
          `${r.date} ${r.dayLabel} ${r.dailyThathbeetPortion} ${r.newMemorizationPortion} ${r.shaykhAudioTitle}`
        }
        columns={[
          {
            key: 'date',
            header: 'Date & Day',
            render: (r) => {
              const isToday = r.date === todayIso;
              return (
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-mono-tabular text-xs font-semibold text-[#202923]">
                      {formatShortDateLabel(r.date)}
                    </p>
                    {isToday && (
                      <span className="text-[10px] font-semibold text-[#173D35] bg-[#EFF7F3] border border-[#C2DFD2] px-1.5 py-0.5 rounded">
                        Today
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#737B75] font-mono-tabular">
                    {r.date} · Week {r.weekNumber}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'daily',
            header: 'Daily Thathbeet (Everyday)',
            render: (r) => {
              const dayAssign = dailyAssignments.find((a) => a.assignedDate === r.date);
              const daySubmitted = dayAssign?.submissionStatus === 'submitted';
              return (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#202923]">{r.dailyThathbeetPortion}</p>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={dayAssign?.submissionStatus ?? 'not_submitted'} />
                    <Link
                      href={`/student/daily-thathbeet?date=${r.date}`}
                      className="text-[11px] font-medium text-[#173D35] hover:underline"
                    >
                      {daySubmitted ? 'View' : 'Submit'}
                    </Link>
                  </div>
                </div>
              );
            },
          },
          {
            key: 'new',
            header: 'New Memorization (Once in Week)',
            render: (r) => (
              <div className="space-y-1">
                <p className="text-xs text-[#202923]">{r.newMemorizationPortion}</p>
                {newMemDone && realSubmissionDate(newMemSub) ? (
                  <p className="text-[11px] font-medium text-[#1E6B4B]">
                    Completed on {realSubmissionDate(newMemSub)}
                  </p>
                ) : (
                  <p className="text-[11px] text-[#737B75]">Submit any 1 day (Sun–Sat)</p>
                )}
              </div>
            ),
          },
          {
            key: 'weekly',
            header: 'Weekly Thathbeet (Once in Week)',
            render: (r) => (
              <div className="space-y-1">
                <p className="text-xs text-[#525D56]">
                  {weeklyAllowed
                    ? r.weeklyThathbeetPortion ?? 'Not scheduled'
                    : 'Not active'}
                </p>
                {weeklyAllowed && (
                  <p
                    className={`text-[11px] ${
                      weeklyDone ? 'font-medium text-[#1E6B4B]' : 'text-[#737B75]'
                    }`}
                  >
                    {weeklyDone && realSubmissionDate(weeklySub)
                      ? `Completed on ${realSubmissionDate(weeklySub)}`
                      : 'Submit any 1 day (Sun–Sat)'}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: 'audio',
            header: 'Portion Pack & Audio',
            render: (r) => (
              <Link
                href="/student/materials"
                className="inline-flex items-center gap-1.5 text-xs text-[#173D35] hover:underline"
              >
                <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{r.shaykhAudioTitle}</span>
              </Link>
            ),
          },
          {
            key: 'deadline',
            header: 'Daily Due Time',
            align: 'right',
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#525D56]">
                {r.submissionDeadline}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

export default function StudentSchedulePage() {
  const { activeStudent, activeStudentBatch, mutoon, schedules, assignments, submissions } =
    useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const mutoonQ = useStudentMutoon({ enabled: !isMock });
  const scheduleQ = useStudentSchedule({ enabled: !isMock });
  const todayAssignmentsQ = useStudentAssignments({ enabled: !isMock });
  const currentWeekNumber = todayAssignmentsQ.data?.[0]?.weekNumber;
  const weekAssignmentsQ = useStudentAssignments(
    currentWeekNumber !== undefined
      ? { week: currentWeekNumber, enabled: !isMock }
      : { enabled: !isMock }
  );
  const submissionsQ = useStudentSubmissions({ enabled: !isMock });

  const batchSchedules = useMemo(
    () => workspaceService.getStudentSchedules(schedules, activeStudentBatch.id),
    [schedules, activeStudentBatch.id]
  );

  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);
  const batchAssignments = workspaceService.getStudentAssignments(
    assignments,
    activeStudentBatch
  );
  const studentSubs = workspaceService.getStudentSubmissions(submissions, activeStudent.id);

  const currentMatn = mutoon.find((m) => m.id === activeStudentBatch.currentMutoonId);

  const weeks = Array.from(new Set(batchSchedules.map((s) => s.weekNumber)));
  const [selectedWeek, setSelectedWeek] = useState<'all' | number>('all');

  const visibleSchedules = useMemo(() => {
    if (selectedWeek === 'all') return batchSchedules;
    return batchSchedules.filter((s) => s.weekNumber === selectedWeek);
  }, [batchSchedules, selectedWeek]);

  // Daily assignments sorted chronologically Sun -> Sat
  const dailyAssignments = useMemo(
    () =>
      batchAssignments
        .filter((a) => a.category === 'daily_thathbeet')
        .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate)),
    [batchAssignments]
  );

  const todayDailyAssignment = workspaceService.getDailyThathbeetForDate(
    assignments,
    activeStudentBatch.id,
    ACTIVE_MOCK_TODAY
  );
  const todayDailySub = todayDailyAssignment
    ? studentSubs.find((s) => s.assignmentId === todayDailyAssignment.id)
    : undefined;

  const dailyCompletedCount = dailyAssignments.filter((a) => {
    const s = studentSubs.find((sub) => sub.assignmentId === a.id);
    return Boolean(s && isSubmittedStatus(s.status));
  }).length;

  const newMemAssignment = batchAssignments.find((a) => a.category === 'new_memorization');
  const newMemSub = newMemAssignment
    ? studentSubs.find((s) => s.assignmentId === newMemAssignment.id)
    : undefined;
  const newMemDoneForWeek = Boolean(newMemSub && isWeeklyCompletedStatus(newMemSub.status));
  const newMemSubDate = newMemSub ? getSubmissionDate(newMemSub) : null;

  const weeklyAssignment = weeklyAllowed
    ? batchAssignments.find((a) => a.category === 'weekly_thathbeet')
    : undefined;
  const weeklySub = weeklyAssignment
    ? studentSubs.find((s) => s.assignmentId === weeklyAssignment.id)
    : undefined;
  const weeklyDoneForWeek = Boolean(weeklySub && isWeeklyCompletedStatus(weeklySub.status));
  const weeklySubDate = weeklySub ? getSubmissionDate(weeklySub) : null;

  const activeWeekNum =
    visibleSchedules[0]?.weekNumber ?? dailyAssignments[0]?.weekNumber ?? 1;
  const weekRangeLabel =
    visibleSchedules.length >= 2
      ? `${formatShortDateLabel(visibleSchedules[0].date)} – ${formatShortDateLabel(
          visibleSchedules[visibleSchedules.length - 1].date
        )}`
      : visibleSchedules[0]?.date ?? 'Current Week';

  if (!isMock) {
    const realError =
      batchQ.error ??
      mutoonQ.error ??
      scheduleQ.error ??
      todayAssignmentsQ.error ??
      weekAssignmentsQ.error ??
      submissionsQ.error;
    if (realError) {
      return (
        <QueryError
          error={realError}
          onRetry={() => {
            void scheduleQ.refetch();
            void todayAssignmentsQ.refetch();
          }}
        />
      );
    }
    if (
      batchQ.isLoading ||
      mutoonQ.isLoading ||
      scheduleQ.isLoading ||
      todayAssignmentsQ.isLoading ||
      weekAssignmentsQ.isLoading
    ) {
      return <QuerySkeleton text="Loading your study schedule…" />;
    }
    return (
      <RealScheduleView
        batchCode={batchQ.data?.code ?? ''}
        batchTimeZone={batchQ.data?.timeZone ?? ''}
        weeklyAllowed={batchQ.data?.weeklyThathbeetEnabled ?? false}
        currentMatnTitle={mutoonQ.data?.current?.title ?? null}
        schedules={scheduleQ.data ?? []}
        weekAssignments={weekAssignmentsQ.data ?? []}
        submissions={submissionsQ.data ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            {activeStudentBatch.code} · {currentMatn?.title ?? 'Active Mutoon'} · Week{' '}
            {activeWeekNum} ({weekRangeLabel})
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Study Schedule &amp; Date-Based Checkpoints
          </h1>
          <p className="text-sm text-[#525D56]">
            Daily Thathbeet is submitted every day ({activeStudentBatch.timeZone}). New Memorization
            and Weekly Thathbeet are submitted <strong className="text-[#202923]">once per week</strong>{' '}
            — completing them on any day marks the whole week complete.
          </p>
        </div>

        {weeks.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
            <button
              type="button"
              onClick={() => setSelectedWeek('all')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedWeek === 'all'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              All Weeks
            </button>
            {weeks.map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setSelectedWeek(wk)}
                className={`px-3 py-1.5 rounded text-xs font-medium font-mono-tabular cursor-pointer transition-colors ${
                  selectedWeek === wk
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                Week {wk}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Three Cadence Checkpoints */}
      <Card>
        <CardHeader
          title={`Week ${activeWeekNum} Submission Cadence`}
          subtitle="Today's Daily Thathbeet plus once-weekly checkpoints due Saturday 11:59 PM"
        />
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Daily Thathbeet */}
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#173D35]">
                  Daily Thathbeet · Everyday
                </span>
                <StatusBadge status={todayDailySub?.status ?? 'not_submitted'} />
              </div>
              <p className="text-sm font-semibold text-[#202923]">
                {todayDailyAssignment?.portionLabel ?? 'Daily Revision'}
              </p>
              <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular">
                  Today: {formatShortDateLabel(ACTIVE_MOCK_TODAY)} · {dailyCompletedCount}/
                  {Math.max(dailyAssignments.length, 7)} days submitted
                </span>
              </p>
            </div>
            <Link
              href="/student/daily-thathbeet"
              className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
            >
              Open Daily Calendar &amp; Submit
            </Link>
          </div>

          {/* 2. New Memorization (Once in Week) */}
          {newMemAssignment && (
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#173D35]">
                    New Memorization · Once in Week
                  </span>
                  <StatusBadge status={newMemSub?.status ?? 'not_submitted'} />
                </div>
                <p className="text-sm font-semibold text-[#202923]">
                  {newMemAssignment.portionLabel}
                </p>
                {newMemDoneForWeek && newMemSubDate ? (
                  <p className="text-xs text-[#1E6B4B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Completed for Week {activeWeekNum} (submitted{' '}
                      <span className="font-mono-tabular">{newMemSubDate}</span>)
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono-tabular">
                      Submit once Sun–Sat · Due {newMemAssignment.dueDate}
                    </span>
                  </p>
                )}
              </div>
              <Link
                href="/student/new-memorization"
                className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                {newMemDoneForWeek ? 'View Weekly Submission' : 'Submit Once This Week'}
              </Link>
            </div>
          )}

          {/* 3. Weekly Thathbeet (Once in Week when eligible) */}
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex flex-col justify-between space-y-3">
            {weeklyAllowed && weeklyAssignment ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#173D35]">
                      Weekly Thathbeet · Once in Week
                    </span>
                    <StatusBadge status={weeklySub?.status ?? 'not_submitted'} />
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">
                    {weeklyAssignment.portionLabel}
                  </p>
                  {weeklyDoneForWeek && weeklySubDate ? (
                    <p className="text-xs text-[#1E6B4B] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Completed for Week {activeWeekNum} (submitted{' '}
                        <span className="font-mono-tabular">{weeklySubDate}</span>)
                      </span>
                    </p>
                  ) : (
                    <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular">
                        Submit once Sun–Sat · Due {weeklyAssignment.dueDate}
                      </span>
                    </p>
                  )}
                </div>
                <Link
                  href="/student/weekly-thathbeet"
                  className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                >
                  {weeklyDoneForWeek ? 'View Weekly Submission' : 'Submit Full Recording'}
                </Link>
              </>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#737B75]">
                  Weekly Thathbeet · Completed Mutoon Only
                </span>
                <p className="text-sm font-semibold text-[#202923]">Not Active for {activeStudentBatch.code}</p>
                <p className="text-xs text-[#525D56]">
                  Weekly Thathbeet opens once your batch completes its first Mutoon book.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* 7-Day Sun-Sat Schedule Table */}
      <DataTable
        data={visibleSchedules}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by date, day, or portion..."
        searchableText={(r) =>
          `${r.date} ${r.dayLabel} ${r.dailyThathbeetPortion} ${r.newMemorizationPortion} ${r.shaykhAudioTitle}`
        }
        columns={[
          {
            key: 'date',
            header: 'Date & Day',
            render: (r) => {
              const isToday = r.date === ACTIVE_MOCK_TODAY;
              return (
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-mono-tabular text-xs font-semibold text-[#202923]">
                      {formatShortDateLabel(r.date)}
                    </p>
                    {isToday && (
                      <span className="text-[10px] font-semibold text-[#173D35] bg-[#EFF7F3] border border-[#C2DFD2] px-1.5 py-0.5 rounded">
                        Today
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#737B75] font-mono-tabular">
                    {r.date} · Week {r.weekNumber}
                  </p>
                </div>
              );
            },
          },
          {
            key: 'daily',
            header: 'Daily Thathbeet (Everyday)',
            render: (r) => {
              const dayAssign = dailyAssignments.find((a) => a.assignedDate === r.date);
              const daySub = dayAssign
                ? studentSubs.find((s) => s.assignmentId === dayAssign.id)
                : undefined;
              return (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#202923]">{r.dailyThathbeetPortion}</p>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={daySub?.status ?? 'not_submitted'} />
                    <Link
                      href={`/student/daily-thathbeet?date=${r.date}`}
                      className="text-[11px] font-medium text-[#173D35] hover:underline"
                    >
                      {daySub && isSubmittedStatus(daySub.status) ? 'View' : 'Submit'}
                    </Link>
                  </div>
                </div>
              );
            },
          },
          {
            key: 'new',
            header: 'New Memorization (Once in Week)',
            render: (r) => (
              <div className="space-y-1">
                <p className="text-xs text-[#202923]">{r.newMemorizationPortion}</p>
                {newMemDoneForWeek && newMemSubDate ? (
                  <p className="text-[11px] font-medium text-[#1E6B4B]">
                    Completed on {newMemSubDate}
                  </p>
                ) : (
                  <p className="text-[11px] text-[#737B75]">Submit any 1 day (Sun–Sat)</p>
                )}
              </div>
            ),
          },
          {
            key: 'weekly',
            header: 'Weekly Thathbeet (Once in Week)',
            render: (r) => (
              <div className="space-y-1">
                <p className="text-xs text-[#525D56]">
                  {weeklyAllowed ? r.weeklyThathbeetPortion ?? 'Completed Matn' : 'Not active'}
                </p>
                {weeklyAllowed && (
                  <p
                    className={`text-[11px] ${
                      weeklyDoneForWeek ? 'font-medium text-[#1E6B4B]' : 'text-[#737B75]'
                    }`}
                  >
                    {weeklyDoneForWeek && weeklySubDate
                      ? `Completed on ${weeklySubDate}`
                      : 'Submit any 1 day (Sun–Sat)'}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: 'audio',
            header: 'Portion Pack & Audio',
            render: (r) => (
              <Link
                href="/student/materials"
                className="inline-flex items-center gap-1.5 text-xs text-[#173D35] hover:underline"
              >
                <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{r.shaykhAudioTitle}</span>
              </Link>
            ),
          },
          {
            key: 'deadline',
            header: 'Daily Due Time',
            align: 'right',
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#525D56]">
                {r.submissionDeadline}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
