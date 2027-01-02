'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Clock } from 'lucide-react';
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

type WeeklyScheduleRow = {
  id: string;
  weekNumber: number;
  date: string;
  dayLabel: string;
  submissionDeadline: string;
  dailyThathbeetPortion: string;
  newMemorizationPortion: string;
  weeklyThathbeetPortion: string | null;
};

function formatScheduleDateLabel(date: string): string {
  try {
    return new Date(`${date}T00:00:00`)
      .toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' })
      .toUpperCase();
  } catch {
    return date.toUpperCase();
  }
}

function WeeklyScheduleTable({
  entries,
  batchCode,
  batchTimeZone,
  matnTitle,
  todayIso,
  weeklyAllowed,
}: {
  entries: WeeklyScheduleRow[];
  batchCode: string;
  batchTimeZone: string;
  matnTitle: string;
  todayIso: string;
  weeklyAllowed: boolean;
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-[#525D56] bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        No schedule posted yet for your batch.
      </p>
    );
  }

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const weekGroups: { weekNumber: number; rows: WeeklyScheduleRow[] }[] = [];
  for (const row of sorted) {
    const last = weekGroups[weekGroups.length - 1];
    if (last && last.weekNumber === row.weekNumber) {
      last.rows.push(row);
    } else {
      weekGroups.push({ weekNumber: row.weekNumber, rows: [row] });
    }
  }

  return (
    <div className="space-y-8 overflow-x-auto">
      {weekGroups.map(({ weekNumber, rows }) => {
        const firstRow = rows[0];
        const lastRow = rows[rows.length - 1];

        // Determine which optional columns actually have data for this week
        const hasNewMem = rows.some((r) => r.newMemorizationPortion?.trim());
        const hasWeekly = weeklyAllowed && rows.some(
          (r) => r.weeklyThathbeetPortion?.trim()
        );

        // Total column count for banner colspan calculations
        const totalCols = 2 + (hasNewMem ? 1 : 0) + (hasWeekly ? 1 : 0);

        const deadlineLabel = /am|pm/i.test(firstRow.submissionDeadline)
          ? firstRow.submissionDeadline
          : `${firstRow.submissionDeadline || '11:59 PM'} ${batchTimeZone}`;

        return (
          <div key={weekNumber} className="rounded-xl overflow-hidden border border-[#D4D8CE]">
            <table className="w-full border-collapse min-w-[400px]">
              <thead>
                {/* Banner row */}
                <tr className="bg-[#173D35] text-white">
                  <th
                    colSpan={Math.ceil(totalCols / 2)}
                    className="px-4 py-3 text-left text-sm font-bold uppercase tracking-wide"
                  >
                    {matnTitle}
                  </th>
                  <th
                    colSpan={totalCols - Math.ceil(totalCols / 2)}
                    className="px-4 py-3 text-right text-xs font-semibold tracking-widest"
                  >
                    <span className="block">{batchCode}</span>
                    <span className="block font-normal opacity-80">
                      STUDY SCHEDULE · WEEK {weekNumber}
                    </span>
                  </th>
                </tr>
                {/* Column headers */}
                <tr className="bg-[#2D5A4E] text-white text-[11px] uppercase font-bold tracking-wide">
                  <th className="border border-[#1E4A3E] px-3 py-2.5 text-left w-28">Date</th>
                  <th className="border border-[#1E4A3E] px-3 py-2.5 text-left">
                    Tathbeet (Daily)
                  </th>
                  {hasNewMem && (
                    <th className="border border-[#1E4A3E] px-3 py-2.5 text-center">
                      New Memorization
                    </th>
                  )}
                  {hasWeekly && (
                    <th className="border border-[#1E4A3E] px-3 py-2.5 text-center">
                      Weekly Tathbeet
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const isToday = row.date === todayIso;
                  const rowBg = isToday
                    ? 'bg-[#EFF7F3]'
                    : i % 2 === 0
                      ? 'bg-[#FAF8F2]'
                      : 'bg-[#FFFFFF]';
                  return (
                    <tr key={row.id}>
                      {/* Date cell */}
                      <td
                        className={`border border-[#D4D8CE] px-3 py-2.5 text-xs font-mono-tabular whitespace-nowrap ${rowBg}${
                          isToday ? ' border-l-2 border-l-[#1E6B4B] font-semibold text-[#1E6B4B]' : ''
                        }`}
                      >
                        {formatScheduleDateLabel(row.date)}
                        {isToday && (
                          <span className="ml-1.5 text-[10px] bg-[#1E6B4B] text-white px-1 py-0.5 rounded">
                            Today
                          </span>
                        )}
                      </td>
                      {/* Daily Tathbeet cell */}
                      <td className={`border border-[#D4D8CE] px-3 py-2.5 text-xs ${rowBg}`}>
                        {row.dailyThathbeetPortion?.trim() || '—'}
                      </td>
                      {/* New Memorization — rowspan on first row only */}
                      {hasNewMem && i === 0 && (
                        <td
                          rowSpan={rows.length}
                          className="border border-[#D4D8CE] px-3 py-2.5 text-xs text-center align-middle font-semibold bg-[#FAF8F2]"
                        >
                          {firstRow.newMemorizationPortion?.trim() || '—'}
                        </td>
                      )}
                      {/* Weekly Tathbeet — rowspan on first row only */}
                      {hasWeekly && i === 0 && (
                        <td
                          rowSpan={rows.length}
                          className="border border-[#D4D8CE] px-3 py-2.5 text-xs text-center align-middle font-semibold bg-[#FAF8F2]"
                        >
                          {firstRow.weeklyThathbeetPortion?.trim() || '—'}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#E7E9E3] text-[#202923] font-semibold text-[11px] uppercase">
                  <td className="border border-[#D4D8CE] px-3 py-2.5">Due Date</td>
                  <td className="border border-[#D4D8CE] px-3 py-2.5">
                    Everyday by {deadlineLabel}
                  </td>
                  {(hasNewMem || hasWeekly) && (
                    <td
                      colSpan={(hasNewMem ? 1 : 0) + (hasWeekly ? 1 : 0)}
                      className="border border-[#D4D8CE] px-3 py-2.5 text-center"
                    >
                      {formatScheduleDateLabel(lastRow.date)} by {deadlineLabel}
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        );
      })}
    </div>
  );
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

      <WeeklyScheduleTable
        entries={visibleSchedules}
        batchCode={batchCode}
        batchTimeZone={batchTimeZone}
        matnTitle={currentMatnTitle ?? 'Active Mutoon'}
        todayIso={todayIso}
        weeklyAllowed={weeklyAllowed}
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

      {/* Weekly Study Schedule Tables */}
      <WeeklyScheduleTable
        entries={visibleSchedules}
        batchCode={activeStudentBatch.code}
        batchTimeZone={activeStudentBatch.timeZone}
        matnTitle={currentMatn?.title ?? 'Active Mutoon'}
        todayIso={ACTIVE_MOCK_TODAY}
        weeklyAllowed={weeklyAllowed}
      />
    </div>
  );
}
