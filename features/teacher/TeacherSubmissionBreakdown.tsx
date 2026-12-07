'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, Clock, Users } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  ACTIVE_MOCK_TODAY,
  formatShortDateLabel,
  getSubmissionDate,
  isSubmittedStatus,
  workspaceService,
} from '@/services/api/workspaceService';
import { AssignmentCategory, AudioSubmission, StudentProfile } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

const CATEGORY_META: Record<
  AssignmentCategory,
  { label: string; shortDesc: string; href: string }
> = {
  daily_thathbeet: {
    label: 'Daily Thathbeet (By Date)',
    shortDesc: 'Submitted every day Sun–Sat by 11:59 PM',
    href: '/teacher/daily-submissions',
  },
  new_memorization: {
    label: 'New Memorization (Once in Week)',
    shortDesc: 'Submitted once any day Sun–Sat — marks week complete',
    href: '/teacher/new-memorization',
  },
  weekly_thathbeet: {
    label: 'Weekly Thathbeet (Once in Week)',
    shortDesc: 'Full-book recording submitted once Sun–Sat for completed Mutoon',
    href: '/teacher/weekly-thathbeet',
  },
};

interface StudentCategoryEntry {
  student: StudentProfile;
  batchCode: string;
  eligible: boolean;
  submitted: boolean;
  submission?: AudioSubmission;
  submissionDate?: string | null;
  portionLabel?: string;
}

export function TeacherSubmissionBreakdown({
  fixedCategory,
  controlledBatchId,
  controlledDate,
  compact = false,
}: {
  fixedCategory?: AssignmentCategory;
  controlledBatchId?: string;
  controlledDate?: string;
  compact?: boolean;
}) {
  const { activeTeacher, batches, students, assignments, schedules, submissions } = useSabeel();

  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );

  const [internalBatchFilter, setInternalBatchFilter] = useState<string>('all');
  const activeBatchFilter = controlledBatchId ?? internalBatchFilter;

  const visibleBatches = useMemo(
    () =>
      activeBatchFilter === 'all'
        ? assignedBatches
        : assignedBatches.filter((b) => b.id === activeBatchFilter),
    [assignedBatches, activeBatchFilter]
  );

  const availableDates = useMemo(
    () =>
      workspaceService.getBatchStudyDates(
        assignments,
        schedules,
        visibleBatches.map((b) => b.id)
      ),
    [assignments, schedules, visibleBatches]
  );

  const defaultDate = availableDates.includes(ACTIVE_MOCK_TODAY)
    ? ACTIVE_MOCK_TODAY
    : availableDates[0] ?? ACTIVE_MOCK_TODAY;

  const [internalDateFilter, setInternalDateFilter] = useState<string>(defaultDate);
  const selectedDate = controlledDate ?? internalDateFilter;
  const effectiveDailyDate = selectedDate === 'all' ? defaultDate : selectedDate;

  const categories: AssignmentCategory[] = fixedCategory
    ? [fixedCategory]
    : ['daily_thathbeet', 'new_memorization', 'weekly_thathbeet'];

  const breakdownByCategory = useMemo(() => {
    const result: Record<AssignmentCategory, StudentCategoryEntry[]> = {
      daily_thathbeet: [],
      new_memorization: [],
      weekly_thathbeet: [],
    };

    for (const batch of visibleBatches) {
      const batchStudents = students.filter(
        (s) => s.batchId === batch.id && s.status === 'active'
      );
      const weeklyEligible = workspaceService.isWeeklyThathbeetEligible(batch);

      const dailyAssignment = workspaceService.getDailyThathbeetForDate(
        assignments,
        batch.id,
        effectiveDailyDate
      );
      const newMemAssignment = assignments
        .filter((a) => a.batchId === batch.id && a.category === 'new_memorization')
        .sort((a, b) => b.weekNumber - a.weekNumber)[0];
      const weeklyAssignment = assignments
        .filter((a) => a.batchId === batch.id && a.category === 'weekly_thathbeet')
        .sort((a, b) => b.weekNumber - a.weekNumber)[0];

      for (const student of batchStudents) {
        // 1. Daily Thathbeet (tied strictly to effectiveDailyDate)
        const dailySub = dailyAssignment
          ? submissions.find(
              (s) => s.studentId === student.id && s.assignmentId === dailyAssignment.id
            )
          : submissions.find(
              (s) =>
                s.studentId === student.id &&
                s.batchId === batch.id &&
                s.category === 'daily_thathbeet' &&
                (s.assignedDate === effectiveDailyDate || getSubmissionDate(s) === effectiveDailyDate)
            );
        result.daily_thathbeet.push({
          student,
          batchCode: batch.code,
          eligible: true,
          submitted: Boolean(dailySub && isSubmittedStatus(dailySub.status)),
          submission: dailySub,
          submissionDate: dailySub ? getSubmissionDate(dailySub) : null,
          portionLabel: dailyAssignment?.portionLabel,
        });

        // 2. New Memorization (once during Sun-Sat week)
        const newSub = newMemAssignment
          ? submissions.find(
              (s) => s.studentId === student.id && s.assignmentId === newMemAssignment.id
            )
          : submissions.find(
              (s) =>
                s.studentId === student.id &&
                s.batchId === batch.id &&
                s.category === 'new_memorization'
            );
        result.new_memorization.push({
          student,
          batchCode: batch.code,
          eligible: true,
          submitted: Boolean(newSub && isSubmittedStatus(newSub.status)),
          submission: newSub,
          submissionDate: newSub ? getSubmissionDate(newSub) : null,
          portionLabel: newMemAssignment?.portionLabel,
        });

        // 3. Weekly Thathbeet (once during Sun-Sat week, only if eligible)
        if (!weeklyEligible) {
          result.weekly_thathbeet.push({
            student,
            batchCode: batch.code,
            eligible: false,
            submitted: false,
          });
        } else {
          const wkSub = weeklyAssignment
            ? submissions.find(
                (s) => s.studentId === student.id && s.assignmentId === weeklyAssignment.id
              )
            : submissions.find(
                (s) =>
                  s.studentId === student.id &&
                  s.batchId === batch.id &&
                  s.category === 'weekly_thathbeet'
              );
          result.weekly_thathbeet.push({
            student,
            batchCode: batch.code,
            eligible: true,
            submitted: Boolean(wkSub && isSubmittedStatus(wkSub.status)),
            submission: wkSub,
            submissionDate: wkSub ? getSubmissionDate(wkSub) : null,
            portionLabel: weeklyAssignment?.portionLabel,
          });
        }
      }
    }

    return result;
  }, [visibleBatches, students, assignments, submissions, effectiveDailyDate]);

  const rosterRows = useMemo(() => {
    const rows: {
      student: StudentProfile;
      batchId: string;
      batchCode: string;
      daily: StudentCategoryEntry | undefined;
      newMem: StudentCategoryEntry | undefined;
      weekly: StudentCategoryEntry | undefined;
      weekDays: { date: string; shortDay: string; status: AudioSubmission['status'] }[];
    }[] = [];

    for (const batch of visibleBatches) {
      const batchStudents = students.filter(
        (s) => s.batchId === batch.id && s.status === 'active'
      );
      const batchDailyAssignments = assignments
        .filter((a) => a.batchId === batch.id && a.category === 'daily_thathbeet')
        .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate));

      for (const student of batchStudents) {
        const weekDays = batchDailyAssignments.map((dayAssign) => {
          const daySub = submissions.find(
            (s) => s.studentId === student.id && s.assignmentId === dayAssign.id
          );
          return {
            date: dayAssign.assignedDate,
            shortDay: (dayAssign.dayLabel ?? dayAssign.assignedDate).slice(0, 3),
            status: daySub?.status ?? 'not_submitted',
          };
        });

        rows.push({
          student,
          batchId: batch.id,
          batchCode: batch.code,
          daily: breakdownByCategory.daily_thathbeet.find((e) => e.student.id === student.id),
          newMem: breakdownByCategory.new_memorization.find((e) => e.student.id === student.id),
          weekly: breakdownByCategory.weekly_thathbeet.find((e) => e.student.id === student.id),
          weekDays,
        });
      }
    }
    return rows;
  }, [visibleBatches, students, assignments, submissions, breakdownByCategory]);

  return (
    <Card>
      <CardHeader
        title={
          fixedCategory
            ? `${CATEGORY_META[fixedCategory].label} — ${formatShortDateLabel(effectiveDailyDate)}`
            : `Student Submission Tracker — ${formatShortDateLabel(effectiveDailyDate)}`
        }
        subtitle="Daily Thathbeet is tracked per selected date; New Memorization & Weekly Thathbeet show week completion and submission date"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {!controlledDate && availableDates.length > 0 && (
              <select
                value={selectedDate}
                onChange={(e) => setInternalDateFilter(e.target.value)}
                aria-label="Filter Daily Thathbeet by study date"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
              >
                {availableDates.map((dt) => (
                  <option key={dt} value={dt}>
                    {formatShortDateLabel(dt)}
                    {dt === ACTIVE_MOCK_TODAY ? ' — Today' : ''}
                  </option>
                ))}
              </select>
            )}

            {!controlledBatchId && (
              <select
                value={internalBatchFilter}
                onChange={(e) => setInternalBatchFilter(e.target.value)}
                aria-label="Filter submission tracker by batch"
                className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
              >
                <option value="all">All Assigned Batches</option>
                {assignedBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.level}
                  </option>
                ))}
              </select>
            )}
          </div>
        }
      />

      <div
        className={`mt-5 grid gap-4 ${
          categories.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
        }`}
      >
        {categories.map((cat) => {
          const entries = breakdownByCategory[cat];
          const eligibleEntries = entries.filter((e) => e.eligible);
          const submittedEntries = eligibleEntries.filter((e) => e.submitted);
          const missingEntries = eligibleEntries.filter((e) => !e.submitted);
          const pct =
            eligibleEntries.length > 0
              ? Math.round((submittedEntries.length / eligibleEntries.length) * 100)
              : 0;
          const meta = CATEGORY_META[cat];

          return (
            <div
              key={cat}
              className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#173D35]">{meta.label}</p>
                    <p className="text-xs text-[#737B75]">
                      {cat === 'daily_thathbeet'
                        ? `Showing date: ${formatShortDateLabel(effectiveDailyDate)}`
                        : meta.shortDesc}
                    </p>
                  </div>
                  {!fixedCategory && (
                    <Link
                      href={meta.href}
                      className="text-xs font-medium text-[#173D35] hover:underline shrink-0"
                    >
                      Queue
                    </Link>
                  )}
                </div>

                {eligibleEntries.length === 0 ? (
                  <div className="rounded-lg bg-[#FFFFFF] border border-[#E7E9E3] px-3 py-2.5 text-xs text-[#737B75]">
                    Not applicable for selected batch (no completed Mutoon book yet).
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xl font-semibold font-mono-tabular text-[#173D35]">
                          {submittedEntries.length} / {eligibleEntries.length}{' '}
                          <span className="text-xs font-normal text-[#525D56]">
                            {cat === 'daily_thathbeet' ? 'submitted on date' : 'completed for week'}
                          </span>
                        </span>
                        <span className="text-xs font-mono-tabular font-medium text-[#525D56]">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E7E9E3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#173D35] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 pt-1">
                      <div className="rounded-lg bg-[#EFF7F3] border border-[#C2DFD2] p-2.5 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1E6B4B] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Submitted ({submittedEntries.length})</span>
                        </p>
                        {submittedEntries.length === 0 ? (
                          <p className="text-xs text-[#525D56]">No recordings submitted yet.</p>
                        ) : (
                          <ul className="space-y-1">
                            {submittedEntries.map((entry) => (
                              <li
                                key={entry.student.id}
                                className="flex items-center justify-between gap-2 text-xs text-[#202923]"
                              >
                                <span className="font-medium truncate">
                                  {entry.student.fullName}{' '}
                                  <span className="text-[#737B75] font-mono-tabular">
                                    ({entry.batchCode}
                                    {entry.submissionDate ? ` · ${entry.submissionDate.slice(5)}` : ''})
                                  </span>
                                </span>
                                {entry.submission && (
                                  <StatusBadge status={entry.submission.status} />
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-lg bg-[#FFFFFF] border border-[#E7E9E3] p-2.5 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#B4690E] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Not Submitted Yet ({missingEntries.length})</span>
                        </p>
                        {missingEntries.length === 0 ? (
                          <p className="text-xs text-[#1E6B4B]">
                            All eligible students have submitted.
                          </p>
                        ) : (
                          <ul className="space-y-1">
                            {missingEntries.map((entry) => (
                              <li
                                key={entry.student.id}
                                className="flex items-center justify-between gap-2 text-xs text-[#525D56]"
                              >
                                <span className="font-medium text-[#202923] truncate">
                                  {entry.student.fullName}{' '}
                                  <span className="text-[#737B75] font-mono-tabular">
                                    ({entry.batchCode})
                                  </span>
                                </span>
                                <span className="text-[11px] text-[#B4690E] shrink-0">
                                  {entry.submission?.status === 'draft'
                                    ? 'Draft only'
                                    : 'Pending'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!compact && !fixedCategory && rosterRows.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#E7E9E3] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#202923] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
              <span>Student-by-Student Date &amp; Weekly Submission Matrix</span>
            </h3>
            <span className="text-xs text-[#737B75] font-mono-tabular inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
              <span>{rosterRows.length} tracked students</span>
            </span>
          </div>

          <div className="overflow-x-auto border border-[#E7E9E3] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F2] border-b border-[#E7E9E3] text-[#525D56]">
                  <th className="py-2.5 px-3.5 font-semibold">Student</th>
                  <th className="py-2.5 px-3.5 font-semibold">Batch</th>
                  <th className="py-2.5 px-3.5 font-semibold">
                    Daily Thathbeet ({formatShortDateLabel(effectiveDailyDate)})
                  </th>
                  <th className="py-2.5 px-3.5 font-semibold">Sun–Sat Daily Log</th>
                  <th className="py-2.5 px-3.5 font-semibold">New Memorization (Once/Wk)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Weekly Thathbeet (Once/Wk)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9E3] bg-[#FFFFFF]">
                {rosterRows.map((row) => (
                  <tr key={row.student.id} className="hover:bg-[#FAF8F2]">
                    <td className="py-3 px-3.5 font-medium text-[#202923]">
                      {row.student.fullName}
                    </td>
                    <td className="py-3 px-3.5 font-mono-tabular text-[#525D56]">
                      {row.batchCode}
                    </td>
                    <td className="py-3 px-3.5">
                      {row.daily?.submitted && row.daily.submission ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={row.daily.submission.status} />
                          <span className="text-[11px] text-[#737B75] font-mono-tabular">
                            {row.daily.submission.submittedAt?.slice(11, 16) ?? ''}
                          </span>
                        </div>
                      ) : (
                        <StatusBadge status="not_submitted" />
                      )}
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-1">
                        {row.weekDays.map((wd) => {
                          const done = isSubmittedStatus(wd.status);
                          const isSelectedDay = wd.date === effectiveDailyDate;
                          return (
                            <span
                              key={wd.date}
                              title={`${wd.date}: ${wd.status.replace('_', ' ')}`}
                              className={`inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-semibold font-mono-tabular border ${
                                done
                                  ? 'bg-[#EFF7F3] text-[#1E6B4B] border-[#C2DFD2]'
                                  : 'bg-[#FAF8F2] text-[#737B75] border-[#E7E9E3]'
                              } ${isSelectedDay ? 'ring-1 ring-[#173D35]' : ''}`}
                            >
                              {wd.shortDay.slice(0, 2)}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-3.5">
                      {row.newMem?.submitted && row.newMem.submission ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={row.newMem.submission.status} />
                          <span className="text-[11px] text-[#737B75] font-mono-tabular">
                            {row.newMem.submissionDate?.slice(5)}
                          </span>
                        </div>
                      ) : (
                        <StatusBadge status="not_submitted" />
                      )}
                    </td>
                    <td className="py-3 px-3.5">
                      {!row.weekly?.eligible ? (
                        <span className="text-[#737B75]">Paused (1st book)</span>
                      ) : row.weekly.submitted && row.weekly.submission ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={row.weekly.submission.status} />
                          <span className="text-[11px] text-[#737B75] font-mono-tabular">
                            {row.weekly.submissionDate?.slice(5)}
                          </span>
                        </div>
                      ) : (
                        <StatusBadge status="not_submitted" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}
