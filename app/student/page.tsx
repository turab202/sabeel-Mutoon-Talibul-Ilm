'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Megaphone,
  Radio,
  TrendingUp,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  ACTIVE_MOCK_TODAY,
  formatShortDateLabel,
  getSubmissionDate,
  isWeeklyCompletedStatus,
  workspaceService,
} from '@/services/api/workspaceService';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { LiveSessionBanner } from '@/components/shared/LiveSessionBanner';
import { useStudentAnnouncements } from '@/hooks/student/useStudentAnnouncements';
import { useStudentAssignments } from '@/hooks/student/useStudentAssignments';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentCourses } from '@/hooks/student/useStudentCourses';
import { useStudentMutoon } from '@/hooks/student/useStudentMutoon';
import { useStudentProfile } from '@/hooks/student/useStudentProfile';
import { useStudentRecitals } from '@/hooks/student/useStudentRecitals';
import { useStudentSubmissions } from '@/hooks/student/useStudentSubmissions';
import type {
  ApiAnnouncementRow,
  ApiCourseRow,
  ApiStudentAssignment,
  ApiStudentRecitalRow,
  ApiSubmission,
} from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function MosqueAccent({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 100"
      fill="none"
      className={className}
    >
      <g fill="currentColor">
        <path d="M18 96V57l7-9 7 9v39h-5V65h-4v31h-5Zm-2-41 9-4 9 4-9-13-9 13Zm8-16 1-8 1 8h-2Z" />
        <path d="M52 96V70c0-13 10-23 23-23s23 10 23 23v26H52Zm7-3h32V70c0-11-8-19-16-19S59 59 59 70v23Zm13-1V74c0-5 2-9 3-9s3 4 3 9v18h-6Z" />
        <path d="M49 70h52c-1-16-12-28-26-28S50 54 49 70Zm20-29c0-4 3-8 6-10 3 2 6 6 6 10H69Zm5-12 1-9 1 9h-2Z" />
        <path d="M145 96V68c0-13 10-23 23-23s23 10 23 23v28h-7V68c0-9-7-16-16-16s-16 7-16 16v28h-7Zm-4-29h54c-1-16-12-28-27-28s-26 12-27 28Zm23-29c0-5 3-9 4-10 2 1 5 5 5 10h-9Zm4-12 1-9 1 9h-2Z" />
        <path d="M125 96V74l5-7 5 7v22h-10Zm-2-23 7-4 7 4-7-11-7 11Z" />
      </g>
      <path d="M8 96h204" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function StudentWelcomeBanner({
  name,
  batchCode,
  batchName,
  timeZone,
  summary,
  courseDetails,
  action,
}: {
  name: string;
  batchCode: string;
  batchName: string;
  timeZone: string;
  summary: string;
  courseDetails?: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <header className="relative isolate overflow-hidden rounded-2xl border border-[#E7E9E3] bg-[#F0F3E9] px-4 py-4 sm:px-6 sm:py-5">
      <MosqueAccent className="pointer-events-none absolute -right-2 bottom-0 z-[-1] h-full w-44 text-[#DCE8D9] opacity-80 sm:w-56" />
      <div className="relative flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E1ECE1] text-[#173D35] sm:flex">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#525D56] sm:text-xs">
              <span className="font-mono-tabular font-semibold text-[#173D35]">{batchCode}</span>
              <span aria-hidden="true">·</span>
              <span>{batchName}</span>
              <span aria-hidden="true">·</span>
              <span>{timeZone}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#173D35] sm:text-3xl">
              Assalamu Alaikum, {name}
            </h1>
            <p className="max-w-2xl text-xs leading-5 text-[#525D56] sm:text-sm">{summary}</p>
            {courseDetails && <p className="text-[11px] leading-5 text-[#525D56]">{courseDetails}</p>}
          </div>
        </div>
        {action}
      </div>
    </header>
  );
}

function DashboardSectionHeading({
  title,
  icon,
  action,
}: {
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#E7E9E3] pb-3">
      <h2 className="flex min-w-0 items-center gap-2 font-display text-base font-semibold text-[#173D35]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF2E9] text-[#1E6B4B]">
          {icon}
        </span>
        <span>{title}</span>
      </h2>
      {action}
    </div>
  );
}

function realSubmissionDate(sub: ApiSubmission | undefined): string | null {
  if (!sub) return null;
  return sub.submissionDate ?? sub.submittedAt?.slice(0, 10) ?? null;
}

function RealStudentOverview({
  batch,
  profile,
  weekAssignments,
  submissions,
  courses,
  recitals,
  currentMatnArabicTitle,
  announcement,
}: {
  batch: {
    code: string;
    name: string;
    summary: string;
    weeklyThathbeetEnabled: boolean;
  };
  profile: { fullName: string; timeZone: string } | null;
  weekAssignments: ApiStudentAssignment[];
  submissions: ApiSubmission[];
  courses: ApiCourseRow[];
  recitals: ApiStudentRecitalRow[];
  currentMatnArabicTitle: string | null;
  announcement: ApiAnnouncementRow | undefined;
}) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyRows = weekAssignments
    .filter((a) => a.category === 'daily_thathbeet')
    .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate));
  const todayDaily =
    dailyRows.find((a) => a.assignedDate === todayIso) ?? dailyRows[0];
  const weeklyRows = weekAssignments.filter((a) => a.cadence === 'weekly_once');
  const overviewAssignments = [...(todayDaily ? [todayDaily] : []), ...weeklyRows];

  const nextRecital =
    recitals.find((r) => r.participationStatus === null) ?? recitals[0];
  const currentCourse = courses.find((c) => c.status === 'active') ?? courses[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      <StudentWelcomeBanner
        name={profile?.fullName ?? 'Student'}
        batchCode={batch.code}
        batchName={batch.name}
        timeZone={profile?.timeZone ?? batch.name}
        summary={batch.summary}
        courseDetails={currentCourse && (
          <>
            Currently in <span className="font-medium text-[#173D35]">{currentCourse.title}</span>
            {' · '}{currentCourse.completedLessons} of {currentCourse.totalLessons} lessons completed
            {' · '}{currentCourse.progressPercent}% complete
          </>
        )}
        action={
          <Link
            href="/student/submissions"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF]/90 px-3.5 text-xs font-semibold text-[#173D35] transition-colors hover:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] focus-visible:ring-offset-2"
          >
            My Submissions <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />

      <LiveSessionBanner sessions={recitals} />

      <Card className="rounded-2xl p-4 sm:p-5">
        <DashboardSectionHeading
          title="What to Study Next"
          icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
          action={
            <Link href="/student/schedule" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
              Full schedule <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <p className="mt-3 text-xs text-[#737B75]">Assignments for {batch.name}</p>
        <div className="mt-1 divide-y divide-[#E7E9E3]">
          {overviewAssignments.map((assignment) => {
            const status = assignment.submissionStatus;
            const sub = submissions.find((s) => s.assignmentId === assignment.id);
            const submittedAt = realSubmissionDate(sub);
            const weeklyDone = assignment.cadence === 'weekly_once' && status === 'submitted';
            const routeHref =
              assignment.category === 'daily_thathbeet'
                ? '/student/daily-thathbeet'
                : assignment.category === 'new_memorization'
                ? '/student/new-memorization'
                : '/student/weekly-thathbeet';

            return (
              <div key={assignment.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF2E9] text-[#1E6B4B]">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-1">
                  <p className="text-[11px] leading-5 text-[#737B75]">
                    {assignment.category === 'daily_thathbeet'
                      ? `Today · ${formatShortDateLabel(assignment.assignedDate)}`
                      : assignment.category === 'new_memorization'
                      ? 'This week · New Memorization'
                      : 'This week · Completed Mutoon revision'}
                    {' · Due '}{assignment.dueDate}
                  </p>
                  <h3 className="break-words text-sm font-semibold text-[#202923]">{assignment.title}</h3>
                  <p className="break-words text-xs text-[#525D56]">{assignment.portionLabel}</p>
                  {weeklyDone && submittedAt && (
                    <p className="text-xs text-[#1E6B4B]">
                      Completed for this week · {formatShortDateLabel(submittedAt)}
                    </p>
                  )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
                  <StatusBadge status={status} className="rounded-full px-2 py-0.5 text-[11px]" />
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="min-w-0 space-y-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <DashboardSectionHeading
            title="Next Live Recital"
            icon={<Radio className="h-4 w-4" aria-hidden="true" />}
            action={<Link href="/student/recitals" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">All recitals <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" /></Link>}
          />
          {nextRecital ? (
            <div className="relative isolate overflow-hidden rounded-xl border border-[#E7E9E3] bg-[#F7F7F0] px-4 py-3">
              <MosqueAccent className="pointer-events-none absolute -right-3 bottom-0 z-[-1] h-20 w-40 text-[#DCE8D9] opacity-70" />
              <p className="relative text-xs font-medium text-[#173D35]">Assigned recital group</p>
              <h3 className="relative mt-1 text-sm font-semibold text-[#202923]">{nextRecital.revisionMaterial}</h3>
              <p className="relative mt-1 text-xs text-[#525D56]">
                <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {nextRecital.date} · {nextRecital.timeLabel}
              </p>
              {nextRecital.zoomLink && (
                <a
                  href={nextRecital.zoomLink}
                  target="_blank"
                  rel="noreferrer"
                  className="relative mt-3 inline-flex h-9 items-center rounded-lg bg-[#173D35] px-3.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A]"
                >
                  Join Zoom
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">No upcoming recital is scheduled.</p>
          )}
        </section>

        <section className="min-w-0 space-y-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <DashboardSectionHeading
            title="Learning Progress"
            icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
            action={<Link href="/student/courses" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">View courses <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" /></Link>}
          />
          {currentCourse ? (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-sm font-medium text-[#202923]">{currentCourse.title}</p>
                <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#173D35]">{currentCourse.progressPercent}%</span>
              </div>
              {currentMatnArabicTitle && (
                <p dir="rtl" lang="ar" className="font-arabic text-base text-[#173D35]">
                  {currentMatnArabicTitle}
                </p>
              )}
              <div className="h-1.5 overflow-hidden rounded-full bg-[#EFECE0]">
                <div className="h-full rounded-full bg-[#1E6B4B]" style={{ width: `${currentCourse.progressPercent}%` }} />
              </div>
              <p className="text-xs text-[#737B75]">
                {currentCourse.completedLessons} of {currentCourse.totalLessons} lessons completed
                {' · Course status: '}{currentCourse.status}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">Course progress will appear here.</p>
          )}
          {batch.weeklyThathbeetEnabled && (
            <Link href="/student/weekly-thathbeet" className="flex items-center gap-2 rounded-lg bg-[#EFF6EF] px-3 py-2.5 text-xs font-medium text-[#173D35] hover:bg-[#E5F0E5]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E6B4B]" aria-hidden="true" />
              Weekly Thathbeet is active for your batch
              <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </section>
      </div>

      {announcement && (
        <section className="flex flex-col gap-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4690E]">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              {announcement.priority === 'important' ? 'Important announcement' : 'Latest announcement'}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#202923]">{announcement.title}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#737B75]">{announcement.body}</p>
          </div>
          <Link href="/student/announcements" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
            Read announcement <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      )}

    </div>
  );
}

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

  const batchQ = useStudentBatch({ enabled: !isMock });
  const profileQ = useStudentProfile({ enabled: !isMock });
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
  const coursesQ = useStudentCourses({ enabled: !isMock });
  const recitalsQ = useStudentRecitals({ enabled: !isMock });
  const mutoonQ = useStudentMutoon({ enabled: !isMock });
  const announcementsQ = useStudentAnnouncements({ enabled: !isMock });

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

  if (!isMock) {
    const realError =
      batchQ.error ??
      profileQ.error ??
      todayAssignmentsQ.error ??
      weekAssignmentsQ.error ??
      submissionsQ.error ??
      coursesQ.error ??
      recitalsQ.error ??
      mutoonQ.error ??
      announcementsQ.error;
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
    if (
      batchQ.isLoading ||
      profileQ.isLoading ||
      todayAssignmentsQ.isLoading ||
      weekAssignmentsQ.isLoading ||
      coursesQ.isLoading ||
      recitalsQ.isLoading ||
      mutoonQ.isLoading ||
      announcementsQ.isLoading
    ) {
      return <QuerySkeleton text="Loading your student dashboard…" variant="dashboard" role="student" />;
    }
    return (
      <RealStudentOverview
        batch={{
          code: batchQ.data?.code ?? '',
          name: batchQ.data?.name ?? '',
          summary: batchQ.data?.summary ?? '',
          weeklyThathbeetEnabled: batchQ.data?.weeklyThathbeetEnabled ?? false,
        }}
        profile={profileQ.data ?? null}
        weekAssignments={weekAssignmentsQ.data ?? []}
        submissions={submissionsQ.data ?? []}
        courses={coursesQ.data ?? []}
        recitals={recitalsQ.data ?? []}
        currentMatnArabicTitle={mutoonQ.data?.current?.arabicTitle ?? null}
        announcement={
          (announcementsQ.data ?? []).find((a) => a.priority === 'important') ??
          (announcementsQ.data ?? [])[0]
        }
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <StudentWelcomeBanner
        name={activeStudent.fullName}
        batchCode={activeStudentBatch.code}
        batchName={activeStudentBatch.name}
        timeZone={activeStudent.timeZone}
        summary={activeStudentBatch.summary}
        courseDetails={currentCourse && (
          <>
            Currently in <span className="font-medium text-[#173D35]">{currentCourse.title}</span>
            {' · '}{currentCourse.completedLessons} of {currentCourse.totalLessons} lessons completed
            {' · '}{currentCourse.progressPercent}% complete
          </>
        )}
        action={
          <Link
            href="/student/submissions"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF]/90 px-3.5 text-xs font-semibold text-[#173D35] transition-colors hover:bg-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] focus-visible:ring-offset-2"
          >
            My Submissions <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      />

      {/* Live session countdown — uses recital group timeUtc for accurate calculation */}
      {recitalGroup && (
        <LiveSessionBanner
          sessions={[]}
          mockSessions={studentRecitals
            .filter((s) => s.participationStatus === 'scheduled')
            .map((s) => ({
              date: s.date,
              timeLabel: s.timeLabel,
              timeUtc: recitalGroup.timeUtc,
              zoomLink: s.zoomLink,
              revisionMaterial: s.revisionMaterial,
              participationStatus: null,
            }))}
        />
      )}

      {/* Priority submission status */}

      {/* Today's and weekly assignments */}
      <Card className="rounded-2xl p-4 sm:p-5">
        <DashboardSectionHeading
          title="What to Study Next"
          icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
          action={
            <Link href="/student/schedule" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
              Full schedule <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <p className="mt-3 text-xs text-[#737B75]">Assignments for {activeStudentBatch.name}</p>
        <div className="mt-1 divide-y divide-[#E7E9E3]">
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
              <div key={assignment.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF2E9] text-[#1E6B4B]">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-1">
                  <p className="text-[11px] leading-5 text-[#737B75]">
                    {assignment.category === 'daily_thathbeet'
                      ? `Today · ${formatShortDateLabel(assignment.assignedDate)}`
                      : assignment.category === 'new_memorization'
                      ? 'This week · New Memorization'
                      : 'This week · Completed Mutoon revision'}
                    {' · Due '}{assignment.dueDate} ({assignment.timeZone})
                  </p>
                  <h3 className="break-words text-sm font-semibold text-[#202923]">{assignment.title}</h3>
                  <p className="break-words text-xs text-[#525D56]">{assignment.portionLabel}</p>
                  {weeklyDone && submittedAt && (
                    <p className="text-xs text-[#1E6B4B]">
                      Completed for this week · {formatShortDateLabel(submittedAt)}
                    </p>
                  )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
                  <StatusBadge status={status} className="rounded-full px-2 py-0.5 text-[11px]" />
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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="min-w-0 space-y-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <DashboardSectionHeading
            title="Next Live Recital"
            icon={<Radio className="h-4 w-4" aria-hidden="true" />}
            action={<Link href="/student/recitals" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">All recitals <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" /></Link>}
          />
          {nextRecital ? (
            <div className="relative isolate overflow-hidden rounded-xl border border-[#E7E9E3] bg-[#F7F7F0] px-4 py-3">
              <MosqueAccent className="pointer-events-none absolute -right-3 bottom-0 z-[-1] h-20 w-40 text-[#DCE8D9] opacity-70" />
              <p className="relative text-xs font-medium text-[#173D35]">{recitalGroup?.name ?? 'Assigned recital group'}</p>
              <h3 className="relative mt-1 text-sm font-semibold text-[#202923]">{nextRecital.revisionMaterial}</h3>
              <p className="relative mt-1 text-xs text-[#525D56]">
                <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {nextRecital.date} · {nextRecital.timeLabel} · {nextRecital.timeZone}
              </p>
              {nextRecital.zoomLink && (
                <a
                  href={nextRecital.zoomLink}
                  target="_blank"
                  rel="noreferrer"
                  className="relative mt-3 inline-flex h-9 items-center rounded-lg bg-[#173D35] px-3.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A]"
                >
                  Join Zoom
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">No upcoming recital is scheduled.</p>
          )}
        </section>

        <section className="min-w-0 space-y-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <DashboardSectionHeading
            title="Learning Progress"
            icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
            action={<Link href="/student/courses" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">View courses <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" /></Link>}
          />
          {currentCourse ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-[#202923]">{currentCourse.title}</p>
                <span className="shrink-0 text-xs font-mono-tabular text-[#525D56]">
                  {currentCourse.progressPercent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#EFECE0]">
                <div className="h-full rounded-full bg-[#1E6B4B]" style={{ width: `${currentCourse.progressPercent}%` }} />
              </div>
              <p className="text-xs text-[#737B75]">
                {currentCourse.completedLessons} of {currentCourse.totalLessons} lessons completed
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#737B75]">Course progress will appear here.</p>
          )}
          {weeklyAllowed && (
            <Link href="/student/weekly-thathbeet" className="flex items-center gap-2 rounded-lg bg-[#EFF6EF] px-3 py-2.5 text-xs font-medium text-[#173D35] hover:bg-[#E5F0E5]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E6B4B]" aria-hidden="true" />
              Weekly Thathbeet is active for your batch
              <ArrowRight className="ml-auto h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </section>
      </div>

      {importantAnnouncement && (
        <section className="flex flex-col gap-3 rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4690E]">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              {importantAnnouncement.priority === 'important' ? 'Important announcement' : 'Latest announcement'}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#202923]">{importantAnnouncement.title}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#737B75]">{importantAnnouncement.body}</p>
          </div>
          <Link href="/student/announcements" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
            Read announcement <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      )}

    </div>
  );
}
