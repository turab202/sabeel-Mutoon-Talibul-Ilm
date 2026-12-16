'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, Calendar, CheckCircle2, Clock, Users, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentCourses } from '@/hooks/student/useStudentCourses';
import { useStudentMutoon } from '@/hooks/student/useStudentMutoon';
import type { ApiCourseRow, ApiMutoonRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealBatchOverview({
  batch,
  currentMatn,
  completedBooks,
  courses,
}: {
  batch: {
    name: string;
    code: string;
    timeZone: string;
    status: string;
    arabicName: string;
    summary: string;
    studyDays: string[];
    weeklyThathbeetEnabled: boolean;
    weeklyThathbeetNote: string | null;
  };
  currentMatn: ApiMutoonRow | null;
  completedBooks: (ApiMutoonRow & { completedAt: string })[];
  courses: ApiCourseRow[];
}) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={batch.name}
          subtitle={`${batch.code} · Cohort Time Zone: ${batch.timeZone}`}
          action={<StatusBadge status={batch.status as 'active' | 'enrolling' | 'completed'} />}
        />

        <div className="mt-5 space-y-5">
          <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#173D35]">
            {batch.arabicName}
          </p>

          <p className="text-sm text-[#525D56] leading-relaxed">
            {batch.summary}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#E7E9E3] text-sm">
            <div>
              <p className="text-xs text-[#737B75]">Lead Instructor</p>
              <p className="font-medium text-[#202923] mt-0.5">Assigned Instructor</p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Enrolled Courses</p>
              <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                {courses.length} active course{courses.length === 1 ? '' : 's'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Study Days</p>
              <p className="font-medium text-[#202923] mt-0.5">
                {batch.studyDays.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Weekly Thathbeet</p>
              <p className="font-medium text-[#202923] mt-0.5">
                {batch.weeklyThathbeetEnabled ? 'Enabled' : 'Paused'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Mutoon Progression &amp; Weekly Thathbeet Policy"
            subtitle="Each batch progresses independently"
          />
          <div className="mt-4 space-y-4">
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
              <p className="text-xs text-[#737B75]">Currently Studying</p>
              <p className="text-sm font-semibold text-[#173D35]">{currentMatn?.title ?? 'Not assigned yet'}</p>
              {currentMatn && (
                <p dir="rtl" lang="ar" className="font-arabic text-base text-[#202923]">
                  {currentMatn.arabicTitle}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#737B75]">
                Completed Mutoon ({completedBooks.length})
              </p>
              {completedBooks.length === 0 ? (
                <p className="text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5">
                  No Mutoon completed yet in {batch.code}. Weekly Thathbeet will activate once your
                  batch completes its first book.
                </p>
              ) : (
                <ul className="space-y-2">
                  {completedBooks.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-sm"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[#202923]">
                        <CheckCircle2 className="w-4 h-4 text-[#1E6B4B]" aria-hidden="true" />
                        <span>{book.title}</span>
                      </span>
                      <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#173D35]">
                        {book.arabicTitle}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2 border-t border-[#E7E9E3] text-xs text-[#525D56] leading-relaxed">
              <span className="font-semibold text-[#202923]">
                Weekly Thathbeet Status ({batch.weeklyThathbeetEnabled ? 'Enabled' : 'Paused'}):{' '}
              </span>
              {batch.weeklyThathbeetNote ?? 'Managed by your teachers and program administrators.'}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Batch Courses &amp; Study Materials"
            action={
              <Link href="/student/courses" className="text-xs font-medium text-[#173D35] hover:underline">
                Open Courses
              </Link>
            }
          />
          <div className="mt-4 space-y-4 text-sm">
            {courses.map((course) => (
              <div key={course.id} className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#202923]">{course.title}</p>
                  <StatusBadge status={course.status} />
                </div>
                <p dir="rtl" lang="ar" className="font-arabic text-base text-[#173D35]">
                  {course.arabicTitle}
                </p>
              </div>
            ))}
            {courses.length === 0 && (
              <p className="text-sm text-[#737B75]">No courses are published for your batch yet.</p>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/student/courses"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View My Courses</span>
              </Link>
              <Link
                href="/student/schedule"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED]"
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Study Schedule</span>
              </Link>
            </div>
            <p className="text-xs text-[#737B75] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recital group times are listed under Recitals.</span>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function StudentBatchPage() {
  const {
    activeStudent,
    activeStudentBatch,
    teachers,
    mutoon,
    recitalGroups,
  } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const coursesQ = useStudentCourses({ enabled: !isMock });
  const mutoonQ = useStudentMutoon({ enabled: !isMock });

  const leadTeacher = teachers.find((t) => t.id === activeStudentBatch.leadTeacherId);
  const currentMatn = mutoon.find((m) => m.id === activeStudentBatch.currentMutoonId);
  const completedBooks = mutoon.filter((m) =>
    activeStudentBatch.completedMutoonIds.includes(m.id)
  );
  const recitalGroup = recitalGroups.find((g) => g.id === activeStudent.recitalGroupId);
  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);

  if (!isMock) {
    const realError = batchQ.error ?? coursesQ.error ?? mutoonQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void batchQ.refetch()} />;
    }
    if (batchQ.isLoading || coursesQ.isLoading || mutoonQ.isLoading) {
      return <QuerySkeleton text="Loading your batch overview…" />;
    }
    return (
      <RealBatchOverview
        batch={{
          name: batchQ.data?.name ?? '',
          code: batchQ.data?.code ?? '',
          timeZone: batchQ.data?.timeZone ?? '',
          status: batchQ.data?.status ?? 'active',
          arabicName: batchQ.data?.arabicName ?? '',
          summary: batchQ.data?.summary ?? '',
          studyDays: batchQ.data?.studyDays ?? [],
          weeklyThathbeetEnabled: batchQ.data?.weeklyThathbeetEnabled ?? false,
          weeklyThathbeetNote: batchQ.data?.weeklyThathbeetNote ?? null,
        }}
        currentMatn={mutoonQ.data?.current ?? null}
        completedBooks={mutoonQ.data?.completed ?? []}
        courses={coursesQ.data ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={activeStudentBatch.name}
          subtitle={`${activeStudentBatch.code} · Level: ${activeStudentBatch.level} · Cohort Time Zone: ${activeStudentBatch.timeZone}`}
          action={<StatusBadge status={activeStudentBatch.status} />}
        />

        <div className="mt-5 space-y-5">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-xl text-[#173D35]"
          >
            {activeStudentBatch.arabicName}
          </p>

          <p className="text-sm text-[#525D56] leading-relaxed">
            {activeStudentBatch.summary}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-[#E7E9E3] text-sm">
            <div>
              <p className="text-xs text-[#737B75]">Lead Instructor</p>
              <p className="font-medium text-[#202923] mt-0.5">
                {leadTeacher?.fullName ?? 'Assigned Instructor'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Cohort Start Date</p>
              <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                {activeStudentBatch.startDate}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Enrolled Peers</p>
              <p className="font-mono-tabular font-medium text-[#202923] mt-0.5 inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                <span>{activeStudentBatch.studentCount} students</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Study Days</p>
              <p className="font-medium text-[#202923] mt-0.5">
                {activeStudentBatch.studyDays.join(', ')}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Mutoon Progression &amp; Weekly Thathbeet Policy"
            subtitle="Each batch progresses independently"
          />
          <div className="mt-4 space-y-4">
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
              <p className="text-xs text-[#737B75]">Currently Studying</p>
              <p className="text-sm font-semibold text-[#173D35]">{currentMatn?.title}</p>
              <p dir="rtl" lang="ar" className="font-arabic text-base text-[#202923]">
                {currentMatn?.arabicTitle}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#737B75]">
                Completed Mutoon ({completedBooks.length})
              </p>
              {completedBooks.length === 0 ? (
                <p className="text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5">
                  No Mutoon completed yet in {activeStudentBatch.code}. Weekly Thathbeet will
                  activate once your batch completes its first book.
                </p>
              ) : (
                <ul className="space-y-2">
                  {completedBooks.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-sm"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-[#202923]">
                        <CheckCircle2 className="w-4 h-4 text-[#1E6B4B]" aria-hidden="true" />
                        <span>{book.title}</span>
                      </span>
                      <span dir="rtl" lang="ar" className="font-arabic text-sm text-[#173D35]">
                        {book.arabicTitle}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-2 border-t border-[#E7E9E3] text-xs text-[#525D56] leading-relaxed">
              <span className="font-semibold text-[#202923]">
                Weekly Thathbeet Status ({weeklyAllowed ? 'Enabled' : 'Paused'}):{' '}
              </span>
              {activeStudentBatch.weeklyThathbeetNote}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Assigned Recital Group &amp; Schedule"
            action={
              <Link href="/student/recitals" className="text-xs font-medium text-[#173D35] hover:underline">
                Open Recitals
              </Link>
            }
          />
          <div className="mt-4 space-y-4 text-sm">
            {recitalGroup ? (
              <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#173D35]">
                  <Video className="w-4 h-4" aria-hidden="true" />
                  <span>{recitalGroup.name}</span>
                </div>
                <p className="text-sm font-medium text-[#202923]">
                  {recitalGroup.displaySchedule}
                </p>
                <p className="text-xs text-[#737B75] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Your Profile Time Zone: {activeStudent.timeZone}</span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#737B75]">No recital group assigned yet.</p>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/student/courses"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                <span>View My Courses</span>
              </Link>
              <Link
                href="/student/schedule"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED]"
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Study Schedule</span>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
