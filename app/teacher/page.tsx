'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function TeacherOverviewPage() {
  const {
    activeTeacher,
    batches,
    mutoon,
    submissions,
    recitalSessions,
    recitalGroups,
  } = useSabeel();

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
  const participationCategories = [
    { label: 'Daily Thathbeet', category: 'daily_thathbeet', href: '/teacher/daily-submissions' },
    { label: 'New Memorization', category: 'new_memorization', href: '/teacher/new-memorization' },
    ...(eligibleBatchIds.size > 0
      ? [{ label: 'Weekly Thathbeet', category: 'weekly_thathbeet', href: '/teacher/weekly-thathbeet' }]
      : []),
  ] as const;

  return (
    <div className="space-y-6">
      <header className="space-y-2 border-b border-[#E7E9E3] pb-5">
        <p className="text-xs text-[#737B75]">
          Teacher · {activeTeacher.timeZone} · {assignedBatches.length} assigned batches
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Assalamu Alaikum, {activeTeacher.fullName}
            </h1>
            <p className="text-sm text-[#525D56]">
              Plan each batch’s learning week and prepare for upcoming live recitals.
            </p>
          </div>
          <Link
            href="/teacher/attendance"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] px-3.5 text-xs font-medium text-[#173D35] hover:bg-[#FAF8F2]"
          >
            Attendance &amp; Observations
          </Link>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#202923]">My Batches</h2>
          <Link href="/teacher/batches" className="text-xs font-medium text-[#173D35] hover:underline">
            All batches
          </Link>
        </div>
        <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
          {assignedBatches.map((batch) => (
            <div key={batch.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#202923]">
                  {batch.code} · {batch.name}
                </p>
                <p className="text-xs text-[#737B75]">
                  {batch.studentCount} students · {batch.timeZone} ·{' '}
                  {mutoon.find((book) => book.id === batch.currentMutoonId)?.title ?? 'Mutoon not set'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={batch.status} />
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

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#202923]">Upcoming Live Recitals</h2>
          <Link href="/teacher/recitals" className="text-xs font-medium text-[#173D35] hover:underline">
            Manage sessions
          </Link>
        </div>
        {upcomingRecitals.length > 0 ? (
          <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
            {upcomingRecitals.map((session) => {
              const batch = batches.find((item) => item.id === session.batchId);
              const group = recitalGroups.find((item) => item.id === session.groupId);
              return (
                <div key={session.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35]">
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      {batch?.code} · {group?.name ?? 'Recital group'}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-[#202923]">{session.revisionMaterial}</h3>
                    <p className="mt-1 text-xs text-[#737B75]">
                      <CalendarDays className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                      {session.date} · {session.timeLabel} · {session.timeZone}
                    </p>
                  </div>
                  <a
                    href={session.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#173D35] px-3.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A]"
                  >
                    Open Zoom
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="border-y border-[#E7E9E3] py-4 text-sm text-[#737B75]">
            No upcoming live recital sessions are scheduled.
          </p>
        )}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#202923]">Plan the Week</h2>
          </div>
          <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
            {[
              { label: 'Assignments', href: '/teacher/assignments' },
              { label: 'Weekly Portion Materials', href: '/teacher/materials' },
              { label: 'Batch Study Schedules', href: '/teacher/schedules' },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="flex min-h-12 items-center justify-between text-sm font-medium text-[#173D35] hover:underline">
                {item.label}<ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[#202923]">Student Participation</h2>
          <p className="text-xs text-[#737B75]">
            Submission status tracks participation. Memorization is checked during live recitals.
          </p>
          <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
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
                <Link key={item.href} href={item.href} className="flex min-h-12 items-center justify-between gap-3 text-sm hover:bg-[#FAF8F2]">
                  <span className="font-medium text-[#202923]">{item.label}</span>
                  <span className="flex items-center gap-2 text-xs text-[#737B75]">
                    {recorded}/{categorySubmissions.length} recorded
                    <ArrowRight className="h-3.5 w-3.5 text-[#173D35]" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
