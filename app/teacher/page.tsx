'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarDays, Layers, Users, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherRecitalSessions } from '@/hooks/teacher/useTeacherRecitalSessions';
import { useTeacherAssignments } from '@/hooks/teacher/useTeacherAssignments';
import { useAuthUser } from '@/lib/auth-store';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function TeacherOverviewPage() {
  const {
    activeTeacher,
    batches,
    mutoon,
    submissions,
    recitalSessions,
    recitalGroups,
  } = useSabeel();

  const authUser = useAuthUser();

  // Real-mode hooks — always called, enabled only when not mock
  const batchesQuery = useTeacherBatches();
  const recitalSessionsQuery = useTeacherRecitalSessions();
  const assignmentsQuery = useTeacherAssignments();

  if (!isMock) {
    if (batchesQuery.isLoading || recitalSessionsQuery.isLoading || assignmentsQuery.isLoading) {
      return <QuerySkeleton text="Loading your teacher dashboard…" variant="dashboard" role="teacher" />;
    }
    const queryError =
      batchesQuery.error ?? recitalSessionsQuery.error ?? assignmentsQuery.error;
    if (queryError) {
      return (
        <QueryError
          error={queryError}
          onRetry={() => {
            void batchesQuery.refetch();
            void recitalSessionsQuery.refetch();
            void assignmentsQuery.refetch();
          }}
        />
      );
    }

    const apiBatches = batchesQuery.data ?? [];
    const apiSessions = recitalSessionsQuery.data ?? [];
    const apiAssignments = assignmentsQuery.data ?? [];

    const upcomingRecitals = apiSessions
      .filter((s) => apiBatches.some((b) => b.id === s.batchId))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3);

    const participationCategories = [
      { label: 'Daily Thathbeet', category: 'daily_thathbeet' as const, href: '/teacher/daily-submissions' },
      { label: 'New Memorization', category: 'new_memorization' as const, href: '/teacher/new-memorization' },
      { label: 'Weekly Thathbeet', category: 'weekly_thathbeet' as const, href: '/teacher/weekly-thathbeet' },
    ];

    // Fix 10: compute total student count across assigned batches
    const totalStudents = apiBatches.reduce((sum, b) => sum + (b.studentCount ?? 0), 0);

    return (
      <div className="space-y-4 sm:space-y-5">
        <header className="flex flex-col gap-4 rounded-2xl border border-[#E7E9E3] bg-[#F1F3E9] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E3EDE2] text-[#173D35] sm:flex">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-xs text-[#737B75]">
                Teacher · {apiBatches.length} assigned batches
              </p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#173D35] sm:text-3xl">
                Assalamu Alaikum, {authUser?.fullName ?? 'Teacher'}
              </h1>
              <p className="max-w-2xl text-sm leading-5 text-[#525D56]">
                Plan each batch&apos;s learning week and prepare for upcoming live recitals.
              </p>
            </div>
          </div>
          <Link
            href="/teacher/attendance"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#173D35] transition-colors hover:bg-[#FAF8F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] focus-visible:ring-offset-2"
          >
            <Users className="mr-2 h-4 w-4" aria-hidden="true" />
            Attendance &amp; Observations
          </Link>
        </header>

        <section className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 sm:gap-3" aria-label="Teacher summary">
          {[
            { label: 'Assigned Batches', value: apiBatches.length, Icon: Layers },
            { label: 'Students', value: totalStudents, Icon: Users },
            { label: 'Upcoming Recitals', value: upcomingRecitals.length, Icon: CalendarDays },
          ].map(({ label, value, Icon }) => (
            <div key={label} className="flex min-w-0 items-center gap-3 rounded-lg border border-[#E7E9E3] bg-[#FFFFFF]/80 px-3 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#EAF4EF] text-[#173D35]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] text-[#737B75]">{label}</p>
                <p className="font-mono-tabular text-lg font-semibold leading-5 text-[#173D35]">{value}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#173D35]">
              <Layers className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
              My Batches
            </h2>
            <Link href="/teacher/batches" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
              All batches <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="space-y-1.5">
            {apiBatches.map((batch) => (
              <div key={batch.id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-[#E7E9E3] bg-[#FFFFFF] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-[#202923]">
                    {batch.code} · {batch.name}
                  </p>
                  <p className="mt-0.5 break-words text-xs leading-5 text-[#737B75]">
                    {batch.timeZone}
                  </p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <StatusBadge status={batch.status} className="rounded-full px-2 py-0.5 text-[11px]" />
                  <span className="hidden h-6 w-px bg-[#D4D8CE] sm:block" aria-hidden="true" />
                  <Link href="/teacher/students" className="text-xs font-medium text-[#173D35] hover:underline">
                    Roster <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
            {apiBatches.length === 0 && (
              <p className="py-4 text-sm text-[#737B75]">No batches are currently assigned.</p>
            )}
          </div>
        </section>

        <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#E7E9E3] pb-3">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#173D35]">
              <Video className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
              Upcoming Live Recitals
            </h2>
            <Link href="/teacher/recitals" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
              Manage sessions
            </Link>
          </div>
          {upcomingRecitals.length > 0 ? (
            <div className="divide-y divide-[#E7E9E3]">
              {upcomingRecitals.map((session) => {
                const batch = apiBatches.find((item) => item.id === session.batchId);
                return (
                  <div key={session.id} className="flex min-w-0 flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1E6B4B]" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#737B75]">
                          {batch?.code}
                        </p>
                        <h3 className="mt-1 break-words text-sm font-semibold text-[#202923]">{session.revisionMaterial}</h3>
                        <p className="mt-1 break-words text-xs leading-5 text-[#737B75]">
                          <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                          {session.date} · {session.timeLabel}
                        </p>
                      </div>
                    </div>
                    <a
                      href={session.zoomLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 w-full shrink-0 items-center justify-center rounded-lg bg-[#173D35] px-3.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#12312A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] sm:w-auto"
                    >
                      Open Zoom <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-4 text-sm text-[#737B75]">
              No upcoming live recital sessions are scheduled.
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
            <h2 className="flex items-center gap-2 border-b border-[#E7E9E3] pb-3 font-display text-base font-semibold text-[#173D35]">
              <CalendarDays className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
              Plan the Week
            </h2>
            <div className="divide-y divide-[#E7E9E3]">
              {[
                { label: 'Weekly Materials & Assignments', href: '/teacher/materials' },
                { label: 'Batch Study Schedules', href: '/teacher/schedules' },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm font-medium text-[#202923] transition-colors hover:bg-[#FAF8F2]">
                  {item.label}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
            <h2 className="flex items-center gap-2 border-b border-[#E7E9E3] pb-3 font-display text-base font-semibold text-[#173D35]">
              <Users className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
              Student Participation
            </h2>
            <p className="text-xs leading-5 text-[#737B75]">
              Submission status tracks participation. Memorization is checked during live recitals.
            </p>
            <div className="divide-y divide-[#E7E9E3]">
              {participationCategories.map((item) => {
                const count = apiAssignments.filter((a) => a.category === item.category).length;
                return (
                  <Link key={item.href} href={item.href} className="flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm transition-colors hover:bg-[#FAF8F2]">
                    <span className="min-w-0 font-medium text-[#202923]">{item.label}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-[#737B75]">
                      <span className="font-mono-tabular">{count}</span> assignments
                      <ArrowRight className="h-3.5 w-3.5 text-[#173D35]" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ── Mock branch ───────────────────────────────────────────────────────────────
  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );
  const assignedBatchIds = new Set(activeTeacher.assignedBatchIds);
  const eligibleBatchIds = new Set(
    assignedBatches
      .filter((batch) => batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0)
      .map((batch) => batch.id)
  );
  const upcomingRecitals = recitalSessions
    .filter((session) => assignedBatchIds.has(session.batchId) && session.participationStatus === 'scheduled')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  const assignedStudentCount = assignedBatches.reduce((total, batch) => total + batch.studentCount, 0);
  const participationCategories = [
    { label: 'Daily Thathbeet', category: 'daily_thathbeet', href: '/teacher/daily-submissions' },
    { label: 'New Memorization', category: 'new_memorization', href: '/teacher/new-memorization' },
    ...(eligibleBatchIds.size > 0
      ? [{ label: 'Weekly Thathbeet', category: 'weekly_thathbeet', href: '/teacher/weekly-thathbeet' }]
      : []),
  ] as const;

  return (
    <div className="space-y-4 sm:space-y-5">
      <header className="flex flex-col gap-4 rounded-2xl border border-[#E7E9E3] bg-[#F1F3E9] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 lg:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E3EDE2] text-[#173D35] sm:flex">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-[#737B75]">
              Teacher · {activeTeacher.timeZone} · {assignedBatches.length} assigned batches
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#173D35] sm:text-3xl">
              Assalamu Alaikum, {activeTeacher.fullName}
            </h1>
            <p className="max-w-2xl text-sm leading-5 text-[#525D56]">
              Plan each batch&apos;s learning week and prepare for upcoming live recitals.
            </p>
          </div>
        </div>
        <Link
          href="/teacher/attendance"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#173D35] transition-colors hover:bg-[#FAF8F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] focus-visible:ring-offset-2"
        >
          <Users className="mr-2 h-4 w-4" aria-hidden="true" />
          Attendance &amp; Observations
        </Link>
      </header>

      <section className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 sm:gap-3" aria-label="Teacher summary">
        {[
          { label: 'Assigned Batches', value: assignedBatches.length, Icon: Layers },
          { label: 'Students', value: assignedStudentCount, Icon: Users },
          { label: 'Upcoming Recitals', value: upcomingRecitals.length, Icon: CalendarDays },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="flex min-w-0 items-center gap-3 rounded-lg border border-[#E7E9E3] bg-[#FFFFFF]/80 px-3 py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#EAF4EF] text-[#173D35]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] text-[#737B75]">{label}</p>
              <p className="font-mono-tabular text-lg font-semibold leading-5 text-[#173D35]">{value}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#173D35]">
            <Layers className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
            My Batches
          </h2>
          <Link href="/teacher/batches" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
            All batches <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="space-y-1.5">
          {assignedBatches.map((batch) => (
            <div key={batch.id} className="flex min-w-0 flex-col gap-2 rounded-lg border border-[#E7E9E3] bg-[#FFFFFF] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-[#202923]">
                  {batch.code} · {batch.name}
                </p>
                <p className="mt-0.5 break-words text-xs leading-5 text-[#737B75]">
                  {batch.studentCount} students · {batch.timeZone} ·{' '}
                  {mutoon.find((book) => book.id === batch.currentMutoonId)?.title ?? 'Mutoon not set'}
                </p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                <StatusBadge status={batch.status} className="rounded-full px-2 py-0.5 text-[11px]" />
                <span className="hidden h-6 w-px bg-[#D4D8CE] sm:block" aria-hidden="true" />
                <Link href="/teacher/students" className="text-xs font-medium text-[#173D35] hover:underline">
                  Roster <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
          {assignedBatches.length === 0 && (
            <p className="py-4 text-sm text-[#737B75]">No batches are currently assigned.</p>
          )}
        </div>
      </section>

      <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-[#E7E9E3] pb-3">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#173D35]">
            <Video className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
            Upcoming Live Recitals
          </h2>
          <Link href="/teacher/recitals" className="shrink-0 text-xs font-medium text-[#173D35] hover:underline">
            Manage sessions
          </Link>
        </div>
        {upcomingRecitals.length > 0 ? (
          <div className="divide-y divide-[#E7E9E3]">
            {upcomingRecitals.map((session) => {
              const batch = batches.find((item) => item.id === session.batchId);
              const group = recitalGroups.find((item) => item.id === session.groupId);
              return (
                <div key={session.id} className="flex min-w-0 flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1E6B4B]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#737B75]">
                        {batch?.code} · {group?.name ?? 'Recital group'}
                      </p>
                      <h3 className="mt-1 break-words text-sm font-semibold text-[#202923]">{session.revisionMaterial}</h3>
                      <p className="mt-1 break-words text-xs leading-5 text-[#737B75]">
                        <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                        {session.date} · {session.timeLabel} · {session.timeZone}
                      </p>
                    </div>
                  </div>
                  <a
                    href={session.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 w-full shrink-0 items-center justify-center rounded-lg bg-[#173D35] px-3.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#12312A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B] sm:w-auto"
                  >
                    Open Zoom <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-4 text-sm text-[#737B75]">
            No upcoming live recital sessions are scheduled.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <h2 className="flex items-center gap-2 border-b border-[#E7E9E3] pb-3 font-display text-base font-semibold text-[#173D35]">
            <CalendarDays className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
            Plan the Week
          </h2>
          <div className="divide-y divide-[#E7E9E3]">
            {[
              { label: 'Weekly Materials & Assignments', href: '/teacher/materials' },
              { label: 'Batch Study Schedules', href: '/teacher/schedules' },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm font-medium text-[#202923] transition-colors hover:bg-[#FAF8F2]">
                {item.label}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <section className="min-w-0 space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5">
          <h2 className="flex items-center gap-2 border-b border-[#E7E9E3] pb-3 font-display text-base font-semibold text-[#173D35]">
            <Users className="h-4 w-4 text-[#1E6B4B]" aria-hidden="true" />
            Student Participation
          </h2>
          <p className="text-xs leading-5 text-[#737B75]">
            Submission status tracks participation. Memorization is checked during live recitals.
          </p>
          <div className="divide-y divide-[#E7E9E3]">
            {participationCategories.map((item) => {
              const categorySubmissions = submissions.filter(
                (submission) =>
                  assignedBatchIds.has(submission.batchId) &&
                  submission.category === item.category &&
                  (item.category !== 'weekly_thathbeet' || eligibleBatchIds.has(submission.batchId))
              );
              const recorded = categorySubmissions.filter(
                (submission) => submission.status !== 'not_submitted' && submission.status !== 'draft'
              ).length;
              return (
                <Link key={item.href} href={item.href} className="flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm transition-colors hover:bg-[#FAF8F2]">
                  <span className="min-w-0 font-medium text-[#202923]">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular">{recorded}/{categorySubmissions.length}</span> recorded
                    <ArrowRight className="h-3.5 w-3.5 text-[#173D35]" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
