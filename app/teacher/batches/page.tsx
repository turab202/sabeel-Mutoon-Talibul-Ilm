'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarDays, ListChecks, Users } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherProgress } from '@/hooks/teacher/useTeacherProgress';
import { num } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function TeacherBatchesPage() {
  const { activeTeacher, batches, mutoon, courses } = useSabeel();

  const batchesQuery = useTeacherBatches();
  const progressQuery = useTeacherProgress();

  if (!isMock) {
    if (batchesQuery.isLoading || progressQuery.isLoading) {
      return <QuerySkeleton text="Loading batches…" />;
    }
    if (batchesQuery.error) {
      return (
        <QueryError
          error={batchesQuery.error}
          onRetry={() => { void batchesQuery.refetch(); }}
        />
      );
    }

    const apiBatches = batchesQuery.data ?? [];
    const progressStudents = progressQuery.data?.students ?? [];

    return (
      <div className="space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
          <p className="text-xs text-[#737B75]">Teacher Dashboard</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Assigned Batches
          </h1>
          <p className="text-sm text-[#525D56]">
            Each batch operates independently with its own Mutoon pace, weekly schedule, and
            Weekly Thathbeet eligibility.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {apiBatches.map((batch) => {
            const studentCount = progressStudents.filter((s) => s.batchId === batch.id).length;
            const sc = batch.scoringConfig;

            return (
              <Card key={batch.id}>
                <CardHeader
                  title={batch.name}
                  subtitle={`${batch.code} · ${batch.level} · ${batch.timeZone}`}
                  action={<StatusBadge status={batch.status} />}
                />

                <div className="mt-4 space-y-4 text-sm">
                  <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35]">
                    {batch.arabicName}
                  </p>
                  <p className="text-xs text-[#525D56] leading-relaxed">{batch.summary}</p>

                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#737B75]">Students (progress)</span>
                      <span className="font-mono-tabular text-[#202923]">{studentCount}</span>
                    </div>
                    {sc && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-[#737B75]">Weekly Thathbeet</span>
                          <span className="font-medium text-[#202923]">
                            {sc.useWeeklyThathbeet ? `Active (max ${num(sc.maxWeeklyThathbeet)})` : 'Disabled'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#737B75]">Exam Pass %</span>
                          <span className="font-mono-tabular text-[#202923]">{sc.examPassPercentage}%</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#737B75]">Study Days</span>
                      <span className="text-[#202923]">{batch.studyDays.join(', ')}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E7E9E3]">
                    <Link
                      href="/teacher/students"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Students</span>
                    </Link>
                    <Link
                      href="/teacher/materials"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Materials & Assignments</span>
                    </Link>
                    <Link
                      href="/teacher/schedules"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Schedule</span>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Mock branch ──────────────────────────────────────────────────────────────
  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">{activeTeacher.fullName}</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Assigned Batches
        </h1>
        <p className="text-sm text-[#525D56]">
          Each batch operates independently with its own Mutoon pace, weekly schedule, and
          Weekly Thathbeet eligibility.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {assignedBatches.map((batch) => {
          const currentMatn = mutoon.find((m) => m.id === batch.currentMutoonId);
          const completedBooks = mutoon.filter((m) =>
            batch.completedMutoonIds.includes(m.id)
          );
          const batchCourses = courses.filter((c) => c.batchId === batch.id);

          return (
            <Card key={batch.id}>
              <CardHeader
                title={batch.name}
                subtitle={`${batch.code} · ${batch.level} · ${batch.timeZone}`}
                action={<StatusBadge status={batch.status} />}
              />

              <div className="mt-4 space-y-4 text-sm">
                <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35]">
                  {batch.arabicName}
                </p>
                <p className="text-xs text-[#525D56] leading-relaxed">{batch.summary}</p>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#737B75]">Current Mutoon</span>
                    <span className="font-medium text-[#202923]">{currentMatn?.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737B75]">Completed Mutoon</span>
                    <span className="font-mono-tabular text-[#202923]">
                      {completedBooks.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737B75]">Weekly Thathbeet</span>
                    <span className="font-medium text-[#202923]">
                      {batch.weeklyThathbeetEnabled ? 'Active' : 'Paused (no completed Mutoon)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737B75]">Active Courses</span>
                    <span className="font-mono-tabular text-[#202923]">
                      {batchCourses.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E7E9E3]">
                  <Link
                    href="/teacher/students"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                  >
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Students</span>
                  </Link>
                  <Link
                    href="/teacher/materials"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                  >
                    <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Materials & Assignments</span>
                  </Link>
                  <Link
                    href="/teacher/schedules"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline"
                  >
                    <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Schedule</span>
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
