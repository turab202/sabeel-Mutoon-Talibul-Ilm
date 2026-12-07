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

export default function StudentSubmissionsHubPage() {
  const { activeStudent, activeStudentBatch, assignments, submissions } = useSabeel();
  const [filter, setFilter] = useState<'all' | 'action_needed' | 'submitted' | 'accepted'>('all');
  const [selectedDate, setSelectedDate] = useState<string>(ACTIVE_MOCK_TODAY);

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
    if (filter === 'action_needed') {
      return enriched.filter(
        (item) =>
          item.status === 'not_submitted' ||
          item.status === 'draft' ||
          item.status === 'correction_needed' ||
          item.status === 'resubmission_required'
      );
    }
    if (filter === 'submitted') {
      return enriched.filter(
        (item) => item.status === 'submitted' || item.status === 'pending_review'
      );
    }
    return enriched.filter((item) => item.status === 'accepted');
  }, [enriched, filter]);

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
                { id: 'action_needed', label: 'Action Needed' },
                { id: 'submitted', label: 'Awaiting Review' },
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
