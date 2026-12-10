'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Megaphone,
} from 'lucide-react';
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

export default function StudentOverviewPage() {
  const {
    activeStudent,
    activeStudentBatch,
    assignments,
    submissions,
    courses,
    recitalSessions,
    recitalGroups,
    announcements,
  } = useSabeel();

  const batchAssignments = workspaceService.getStudentAssignments(
    assignments,
    activeStudentBatch
  );
  const todayDailyAssignment = workspaceService.getDailyThathbeetForDate(
    assignments,
    activeStudentBatch.id,
    ACTIVE_MOCK_TODAY
  );
  const overviewAssignments = [
    ...(todayDailyAssignment ? [todayDailyAssignment] : []),
    ...batchAssignments.filter((a) => a.cadence === 'weekly_once'),
  ];
  const studentSubmissions = workspaceService.getStudentSubmissions(
    submissions,
    activeStudent.id
  );
  const studentCourses = workspaceService.getStudentCourses(
    courses,
    activeStudentBatch.id
  );
  const studentRecitals = workspaceService.getStudentRecitals(
    recitalSessions,
    activeStudent
  );
  const batchAnnouncements = workspaceService.getVisibleStudentAnnouncements(
    announcements,
    activeStudentBatch.id
  );
  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);
  const nextRecital = studentRecitals.find((r) => r.participationStatus === 'scheduled') ?? studentRecitals[0];
  const recitalGroup = recitalGroups.find((group) => group.id === activeStudent.recitalGroupId);
  const importantAnnouncement =
    batchAnnouncements.find((announcement) => announcement.priority === 'important') ??
    batchAnnouncements[0];
  const currentCourse = studentCourses.find((course) => course.status === 'active') ?? studentCourses[0];

  const getSubmissionFor = (assignmentId: string) =>
    studentSubmissions.find((s) => s.assignmentId === assignmentId);

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-[#E7E9E3] pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
          <span className="font-mono-tabular font-medium text-[#173D35]">
            {activeStudentBatch.code}
          </span>
          <span aria-hidden="true">·</span>
          <span>{activeStudentBatch.name}</span>
          <span aria-hidden="true">·</span>
          <span>{activeStudent.timeZone}</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Assalamu Alaikum, {activeStudent.fullName}
            </h1>
            <p className="text-sm text-[#525D56] max-w-2xl">{activeStudentBatch.summary}</p>
          </div>
          <Link
            href="/student/submissions"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2]"
          >
            My Submissions
          </Link>
        </div>
        {currentCourse && (
          <p className="text-xs text-[#737B75]">
            Current course: <span className="font-medium text-[#202923]">{currentCourse.title}</span>
            {' · '}{currentCourse.completedLessons}/{currentCourse.totalLessons} lessons
            {' · '}{currentCourse.progressPercent}% complete
          </p>
        )}
      </header>

      {/* Priority submission status */}
      {studentSubmissions.some(
        (submission) =>
          submission.status === 'correction_needed' || submission.status === 'resubmission_required'
      ) && (
        <div className="flex flex-col gap-3 border-l-4 border-[#C6A66B] bg-[#FAF8F2] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B4690E]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#202923]">Submission status updated</p>
              <p className="text-xs text-[#525D56]">
                Check your submissions for the latest status and any follow-up details.
              </p>
            </div>
          </div>
          <Link href="/student/submissions" className="text-xs font-semibold text-[#173D35] hover:underline">
            View submissions
          </Link>
        </div>
      )}

      {/* Today's and weekly assignments */}
      <Card>
        <CardHeader
          title="What to Study Next"
          subtitle={`Assignments for ${activeStudentBatch.name}`}
          action={
            <Link href="/student/schedule" className="text-xs font-medium text-[#173D35] hover:underline">
              Full schedule
            </Link>
          }
        />
        <div className="mt-2 divide-y divide-[#E7E9E3]">
          {overviewAssignments.map((assignment) => {
            const submission = getSubmissionFor(assignment.id);
            const status = submission?.status ?? 'not_submitted';
            const submittedAt = submission ? getSubmissionDate(submission) : null;
            const weeklyDone =
              assignment.cadence === 'weekly_once' && isWeeklyCompletedStatus(status);
            const routeHref =
              assignment.category === 'daily_thathbeet'
                ? '/student/daily-thathbeet'
                : assignment.category === 'new_memorization'
                ? '/student/new-memorization'
                : '/student/weekly-thathbeet';

            return (
              <div key={assignment.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-[#737B75]">
                    {assignment.category === 'daily_thathbeet'
                      ? `Today · ${formatShortDateLabel(assignment.assignedDate)}`
                      : assignment.category === 'new_memorization'
                      ? 'This week · New Memorization'
                      : 'This week · Completed Mutoon revision'}
                    {' · Due '}{assignment.dueDate} ({assignment.timeZone})
                  </p>
                  <h3 className="text-sm font-semibold text-[#202923]">{assignment.title}</h3>
                  <p className="text-xs text-[#525D56]">{assignment.portionLabel}</p>
                  {weeklyDone && submittedAt && (
                    <p className="text-xs text-[#1E6B4B]">
                      Completed for this week · {formatShortDateLabel(submittedAt)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <StatusBadge status={status} />
                  <Link href={routeHref} className="text-xs font-semibold text-[#173D35] hover:underline">
                    {weeklyDone ? 'View assignment' : 'Open assignment'}
                    <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
          {overviewAssignments.length === 0 && (
            <p className="py-4 text-sm text-[#737B75]">No assignments are scheduled for today.</p>
          )}
        </div>
      </Card>

      {/* Learning and live recital priorities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#202923]">Next Live Recital</h2>
            <Link href="/student/recitals" className="text-xs font-medium text-[#173D35] hover:underline">
              All recitals
            </Link>
          </div>
          {nextRecital ? (
            <div className="border-l-4 border-[#C6A66B] bg-[#FFFFFF] px-4 py-3">
              <p className="text-xs font-medium text-[#173D35]">{recitalGroup?.name ?? 'Assigned recital group'}</p>
              <h3 className="mt-1 text-sm font-semibold text-[#202923]">{nextRecital.revisionMaterial}</h3>
              <p className="mt-1 text-xs text-[#525D56]">
                <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {nextRecital.date} · {nextRecital.timeLabel} · {nextRecital.timeZone}
              </p>
              {nextRecital.zoomLink && (
                <a
                  href={nextRecital.zoomLink}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex h-9 items-center rounded-lg bg-[#173D35] px-3.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A]"
                >
                  Join Zoom
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">No upcoming recital is scheduled.</p>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#202923]">Learning Progress</h2>
            <Link href="/student/courses" className="text-xs font-medium text-[#173D35] hover:underline">
              View courses
            </Link>
          </div>
          {currentCourse ? (
            <div className="space-y-2 border-b border-[#E7E9E3] pb-3">
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-[#202923]">{currentCourse.title}</p>
                <span className="shrink-0 text-xs font-mono-tabular text-[#525D56]">
                  {currentCourse.progressPercent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#EFECE0]">
                <div className="h-full bg-[#173D35]" style={{ width: `${currentCourse.progressPercent}%` }} />
              </div>
              <p className="text-xs text-[#737B75]">
                {currentCourse.completedLessons} of {currentCourse.totalLessons} lessons completed
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">Course progress will appear here.</p>
          )}
          {weeklyAllowed && (
            <Link href="/student/weekly-thathbeet" className="text-xs font-medium text-[#173D35] hover:underline">
              Weekly Thathbeet is active for your batch
            </Link>
          )}
        </section>
      </div>

      {importantAnnouncement && (
        <section className="flex flex-col gap-2 border-t border-[#E7E9E3] pt-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4690E]">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              {importantAnnouncement.priority === 'important' ? 'Important announcement' : 'Latest announcement'}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#202923]">{importantAnnouncement.title}</p>
          </div>
          <Link href="/student/announcements" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
            Read announcement
          </Link>
        </section>
      )}

    </div>
  );
}
