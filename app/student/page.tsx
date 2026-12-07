'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Megaphone,
  Video,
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
    examinations,
    announcements,
    studentResults,
    weeklyResults,
    weeklyPortions,
    mutoon,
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
  const studentExams = workspaceService.getStudentExaminations(
    examinations,
    activeStudentBatch.id
  );
  const batchAnnouncements = workspaceService.getVisibleStudentAnnouncements(
    announcements,
    activeStudentBatch.id
  );
  const myOfficialResults = workspaceService.getPrivateStudentResults(
    studentResults,
    activeStudent.id
  );
  const myWeeklyResults = workspaceService.getPrivateStudentWeeklyResults(
    weeklyResults,
    activeStudent.id
  );
  const latestOfficialResult = myOfficialResults[0];
  const latestWeeklyResult = myWeeklyResults[0];
  const latestWeeklyPortion = workspaceService.getBatchWeeklyPortions(
    weeklyPortions,
    activeStudentBatch.id
  )[0];
  const latestPortionMatn = mutoon.find((m) => m.id === latestWeeklyPortion?.mutoonId);
  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);

  const actionNeededSubmissions = studentSubmissions.filter(
    (s) => s.status === 'correction_needed' || s.status === 'resubmission_required'
  );
  const nextRecital = studentRecitals.find((r) => r.participationStatus === 'scheduled') ?? studentRecitals[0];

  const getSubmissionFor = (assignmentId: string) =>
    studentSubmissions.find((s) => s.assignmentId === assignmentId);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
            <span className="font-mono-tabular font-medium text-[#173D35]">
              {activeStudentBatch.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeStudentBatch.name}</span>
            <span aria-hidden="true">·</span>
            <span>Local Time: {activeStudent.timeZone}</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Assalamu Alaikum, {activeStudent.fullName}
          </h1>
          <p className="text-sm text-[#525D56] max-w-2xl">{activeStudentBatch.summary}</p>
        </div>

        <div className="grid grid-cols-3 gap-5 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E7E9E3] shrink-0">
          <div>
            <p className="text-xs text-[#737B75]">Daily Streak</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#173D35]">
              {activeStudent.dailyThathbeetStreak} days
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Completed</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
              {activeStudent.completedAssignments}/{activeStudent.totalAssigned}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Weekly Thathbeet</p>
            <p className="text-sm font-semibold text-[#202923] mt-0.5">
              {weeklyAllowed ? 'Active' : 'Not Active'}
            </p>
          </div>
        </div>
      </div>

      {/* Priority Teacher Correction Banner */}
      {actionNeededSubmissions.length > 0 && (
        <div className="bg-[#FDF8F0] border border-[#ECD5B4] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B4690E] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#202923]">
                Correction or Resubmission Requested ({actionNeededSubmissions.length})
              </p>
              <p className="text-xs text-[#525D56]">
                {actionNeededSubmissions[0].mutoonTitle} ({actionNeededSubmissions[0].portionLabel}):{' '}
                {actionNeededSubmissions[0].teacherFeedback}
              </p>
            </div>
          </div>
          <Link
            href={
              actionNeededSubmissions[0].category === 'daily_thathbeet'
                ? '/student/daily-thathbeet'
                : actionNeededSubmissions[0].category === 'new_memorization'
                ? '/student/new-memorization'
                : '/student/weekly-thathbeet'
            }
            className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0"
          >
            Review &amp; Resubmit
          </Link>
        </div>
      )}

      {/* Latest Pushed Weekly Portion Pack (Photo, Audio & Explanation) */}
      {latestWeeklyPortion && (
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
              <span className="font-mono-tabular font-semibold text-[#173D35]">
                Week {latestWeeklyPortion.weekNumber} Study Pack
              </span>
              <span aria-hidden="true">·</span>
              <span>{latestPortionMatn?.title ?? 'Active Mutoon'}</span>
              <span aria-hidden="true">·</span>
              <span>Pushed {latestWeeklyPortion.publishedAt}</span>
            </div>
            <h2 className="text-base font-semibold text-[#202923]">
              {latestWeeklyPortion.title}
            </h2>
            <p className="text-xs text-[#525D56] truncate">
              Includes Portion Photo/Slide, Teacher Audio ({Math.round(latestWeeklyPortion.audioDurationSeconds / 60)} min), &amp; Shaykh Explanation.
            </p>
          </div>
          <Link
            href="/student/materials"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0"
          >
            <span>Open Photo, Audio &amp; Explanation</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Today's Assignments */}
      <Card>
        <CardHeader
          title="Today's Memorization & Revision Assignments"
          subtitle={`Configured independently for ${activeStudentBatch.name}`}
          action={
            <div className="flex items-center gap-4">
              <Link
                href="/student/materials"
                className="text-xs font-medium text-[#525D56] hover:text-[#173D35]"
              >
                Lesson Reader
              </Link>
              <Link
                href="/student/submissions"
                className="text-xs font-medium text-[#173D35] hover:underline underline-offset-4"
              >
                Submission Desk
              </Link>
            </div>
          }
        />

        <div className="mt-4 space-y-4">
          {overviewAssignments.map((assignment) => {
            const sub = getSubmissionFor(assignment.id);
            const status = sub?.status ?? 'not_submitted';
            const subDate = sub ? getSubmissionDate(sub) : null;
            const weeklyDone =
              assignment.cadence === 'weekly_once' && isWeeklyCompletedStatus(status);
            const routeHref =
              assignment.category === 'daily_thathbeet'
                ? '/student/daily-thathbeet'
                : assignment.category === 'new_memorization'
                ? '/student/new-memorization'
                : '/student/weekly-thathbeet';

            return (
              <div
                key={assignment.id}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="space-y-0.5">
                    <p className="text-xs text-[#737B75]">
                      {assignment.category === 'daily_thathbeet'
                        ? `A. Daily Thathbeet · Today (${formatShortDateLabel(assignment.assignedDate)})`
                        : assignment.category === 'new_memorization'
                        ? 'B. New Memorization · Once in Week (Sun–Sat)'
                        : 'C. Weekly Thathbeet (Completed Mutoon) · Once in Week'}{' '}
                      · Due {assignment.dueDate} ({assignment.timeZone})
                    </p>
                    <h3 className="text-base font-semibold text-[#202923]">
                      {assignment.title}
                    </h3>
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525D56]">
                  <span>
                    Recited from memory · Matn text stays hidden on the recording screen.
                  </span>
                  <Link
                    href="/student/materials"
                    className="text-[#173D35] font-medium hover:underline"
                  >
                    Revise in Portion Pack
                  </Link>
                </div>

                {weeklyDone && subDate && (
                  <p className="text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2">
                    Completed for Week {assignment.weekNumber} (submitted on {subDate}).
                  </p>
                )}

                {sub?.teacherFeedback && (
                  <p className="text-xs text-[#B4690E] bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg px-3.5 py-2.5">
                    Teacher Feedback ({sub.reviewerName}): {sub.teacherFeedback}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#737B75]">{assignment.portionLabel}</span>
                  <Link
                    href={routeHref}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#173D35] hover:underline"
                  >
                    <span>
                      {assignment.category === 'daily_thathbeet'
                        ? 'Open 7-Day Daily Calendar & Submit'
                        : weeklyDone
                        ? 'View Weekly Submission'
                        : 'Open & Submit Audio'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}

          {!weeklyAllowed && (
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 text-xs text-[#525D56] leading-relaxed">
              <span className="font-semibold text-[#202923]">
                Weekly Thathbeet Notice for {activeStudentBatch.code}:{' '}
              </span>
              {activeStudentBatch.weeklyThathbeetNote}
            </div>
          )}
        </div>
      </Card>

      {/* Courses, Next Recital & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="My Active Courses"
            action={
              <Link href="/student/courses" className="text-xs font-medium text-[#173D35] hover:underline">
                View All Courses
              </Link>
            }
          />
          <div className="mt-4 divide-y divide-[#E7E9E3]">
            {studentCourses.map((course) => (
              <div key={course.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#202923]">{course.title}</p>
                  <StatusBadge status={course.status} />
                </div>
                <div className="w-full h-1.5 bg-[#EFECE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#173D35] rounded-full"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#737B75]">
                  <span className="font-arabic text-sm text-[#173D35]" dir="rtl" lang="ar">
                    {course.arabicTitle}
                  </span>
                  <span className="font-mono-tabular">
                    {course.completedLessons}/{course.totalLessons} lessons ({course.progressPercent}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E7E9E3] flex items-center justify-between text-xs">
            <Link
              href="/student/mutoon"
              className="inline-flex items-center gap-1.5 font-medium text-[#173D35] hover:underline"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Browse Batch Mutoon</span>
            </Link>
            <Link
              href="/student/schedule"
              className="font-medium text-[#525D56] hover:text-[#173D35]"
            >
              Study Schedule
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Results, Recitals, Exams &amp; Notices"
            action={
              <Link href="/student/results" className="text-xs font-medium text-[#173D35] hover:underline">
                My Results
              </Link>
            }
          />
          <div className="mt-4 space-y-4 text-sm">
            {nextRecital && (
              <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35]">
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Next Weekly Group Recital</span>
                  </span>
                  <span className="text-xs font-mono-tabular text-[#737B75]">{nextRecital.date}</span>
                </div>
                <p className="font-medium text-[#202923]">{nextRecital.revisionMaterial}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <p className="text-xs text-[#737B75]">
                    {nextRecital.timeLabel} · {nextRecital.timeZone}
                  </p>
                  <a
                    href={nextRecital.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#173D35] underline underline-offset-4 hover:text-[#12312A]"
                  >
                    <span>Join Zoom Meeting</span>
                  </a>
                </div>
              </div>
            )}

            {/* Recently Published Weekly Result & Latest Final Result */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Link
                href="/student/weekly-results"
                className="block bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 hover:border-[#C6A66B] transition-colors"
              >
                <p className="text-xs text-[#737B75]">Recent Weekly Result</p>
                {latestWeeklyResult ? (
                  <>
                    <p className="text-sm font-semibold font-mono-tabular text-[#173D35] mt-1">
                      {latestWeeklyResult.weeklyTotal} / {latestWeeklyResult.weeklyMax}
                    </p>
                    <p className="text-xs text-[#525D56] truncate mt-0.5">
                      {latestWeeklyResult.weekLabel}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#525D56] mt-1">No weekly result yet</p>
                )}
              </Link>

              <Link
                href="/student/results"
                className="block bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 hover:border-[#C6A66B] transition-colors"
              >
                <p className="text-xs text-[#737B75]">Latest Official Result</p>
                {latestOfficialResult ? (
                  <>
                    <p className="text-sm font-semibold font-mono-tabular text-[#173D35] mt-1">
                      {latestOfficialResult.totalMarks} / {latestOfficialResult.maxTotalMarks} ·{' '}
                      {latestOfficialResult.examPassStatus === 'pass'
                        ? 'Exam Passed'
                        : latestOfficialResult.examPassStatus === 'fail'
                        ? 'Re-exam'
                        : 'Graded'}
                    </p>
                    <p className="text-xs text-[#525D56] truncate mt-0.5">
                      {latestOfficialResult.mutoonTitle}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#525D56] mt-1">Pending publication</p>
                )}
              </Link>
            </div>

            {studentExams.slice(0, 2).map((exam) => (
              <div
                key={exam.id}
                className="flex items-center justify-between gap-3 border-t border-[#E7E9E3] pt-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#202923] truncate">{exam.title}</p>
                  <p className="text-xs text-[#737B75] flex items-center gap-1.5 mt-0.5">
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono-tabular">{exam.scheduledDate}</span>
                    <span>· {exam.type === 'oral' ? 'Zoom Oral' : 'Written Form'}</span>
                  </p>
                </div>
                <StatusBadge status={exam.availabilityStatus} />
              </div>
            ))}

            {batchAnnouncements[0] && (
              <div className="border-t border-[#E7E9E3] pt-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#737B75] inline-flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    <span>Latest Announcement · {batchAnnouncements[0].publishedAt}</span>
                  </p>
                  <p className="text-sm font-medium text-[#202923] truncate mt-0.5">
                    {batchAnnouncements[0].title}
                  </p>
                </div>
                <Link
                  href="/student/announcements"
                  className="text-xs font-medium text-[#173D35] hover:underline shrink-0"
                >
                  Read
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
