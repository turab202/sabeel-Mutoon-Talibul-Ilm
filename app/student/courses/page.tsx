'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronDown } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentCourses } from '@/hooks/student/useStudentCourses';
import { useStudentLessons } from '@/hooks/student/useStudentLessons';
import type { ApiCourseRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealCoursesList({
  batchCode,
  batchName,
  courses,
}: {
  batchCode: string;
  batchName: string;
  courses: ApiCourseRow[];
}) {
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(
    courses.find((c) => c.status === 'active')?.id ?? courses[0]?.id ?? null
  );
  const lessonsQ = useStudentLessons(expandedCourseId);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {batchCode} · {batchName}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">My Courses</h1>
        <p className="text-sm text-[#525D56]">
          Courses assigned specifically to your batch, pairing each Mutoon book with its lessons,
          Shaykh audio explanations, and memorization targets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {courses.map((course) => {
          const expanded = expandedCourseId === course.id;
          return (
            <Card key={course.id}>
              <CardHeader
                title={course.title}
                subtitle={`Course · Status: ${course.status}`}
                action={<StatusBadge status={course.status} />}
              />

              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#173D35]">
                    {course.arabicTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => setExpandedCourseId(expanded ? null : course.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] hover:underline cursor-pointer"
                  >
                    <span>{expanded ? 'Hide Lessons' : 'View Lessons'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${expanded ? '' : '-rotate-90'}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {expanded && (
                  <div className="space-y-2">
                    {lessonsQ.isLoading && (
                      <p className="text-xs text-[#737B75]">Loading published lessons…</p>
                    )}
                    {lessonsQ.error && (
                      <p className="text-xs text-[#B42318]">
                        Lessons could not be loaded. Please try again.
                      </p>
                    )}
                    {(lessonsQ.data ?? []).map((lesson) => (
                      <div
                        key={lesson.id}
                        className="flex items-center justify-between gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202923] truncate">
                            Lesson {lesson.orderIndex}: {lesson.title}
                          </p>
                          <p className="text-xs text-[#737B75] truncate">
                            {lesson.assignedPortion}
                          </p>
                        </div>
                        <p dir="rtl" lang="ar" className="font-arabic text-sm text-[#173D35] shrink-0">
                          {lesson.arabicTitle}
                        </p>
                      </div>
                    ))}
                    {expanded && !lessonsQ.isLoading && (lessonsQ.data ?? []).length === 0 && (
                      <p className="text-xs text-[#737B75]">
                        No lessons published for this course yet.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E9E3]">
                  <span className="text-xs text-[#737B75]">
                    Lesson materials are available in the reader.
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/student/materials"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Lesson Reader</span>
                    </Link>
                    <Link
                      href="/student/schedule"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <span>View Schedule</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        {courses.length === 0 && (
          <p className="text-sm text-[#737B75]">
            No courses are assigned to your batch yet.
          </p>
        )}
      </div>
    </div>
  );
}

export default function StudentCoursesPage() {
  const { activeStudentBatch, courses, mutoon, teachers, lessons, completedLessonIds } =
    useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const coursesQ = useStudentCourses({ enabled: !isMock });

  const studentCourses = workspaceService.getStudentCourses(
    courses,
    activeStudentBatch.id
  );

  if (!isMock) {
    const realError = batchQ.error ?? coursesQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void coursesQ.refetch()} />;
    }
    if (batchQ.isLoading || coursesQ.isLoading) {
      return <QuerySkeleton text="Loading your batch courses…" />;
    }
    return (
      <RealCoursesList
        batchCode={batchQ.data?.code ?? ''}
        batchName={batchQ.data?.name ?? ''}
        courses={coursesQ.data ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {activeStudentBatch.code} · {activeStudentBatch.name}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">My Courses</h1>
        <p className="text-sm text-[#525D56]">
          Courses assigned specifically to your batch, pairing each Mutoon book with its lessons,
          Shaykh audio explanations, and memorization targets.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {studentCourses.map((course) => {
          const matn = mutoon.find((m) => m.id === course.mutoonId);
          const teacher = teachers.find((t) => t.id === course.teacherId);
          const courseLessons = lessons.filter((l) => l.courseId === course.id);
          const studiedCount = courseLessons.filter((l) =>
            completedLessonIds.includes(l.id)
          ).length;

          return (
            <Card key={course.id}>
              <CardHeader
                title={course.title}
                subtitle={`${matn?.discipline ?? 'Curriculum'} · Instructor: ${teacher?.fullName ?? 'Assigned'}`}
                action={<StatusBadge status={course.status} />}
              />

              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p dir="rtl" lang="ar" className="font-arabic text-xl text-[#173D35]">
                    {course.arabicTitle}
                  </p>
                  <span className="text-xs font-mono-tabular text-[#525D56]">
                    {course.completedLessons}/{course.totalLessons} lessons completed ({course.progressPercent}%)
                  </span>
                </div>

                <div className="w-full h-2 bg-[#EFECE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#173D35] rounded-full"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>

                {matn && (
                  <ArabicTextBlock
                    title="Matn Opening Excerpt"
                    sourceLabel={matn.arabicAuthor}
                    text={matn.sampleArabicExcerpt}
                    size="sm"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7E9E3]">
                  <span className="text-xs text-[#737B75]">
                    Published lessons in reader: {courseLessons.length} ({studiedCount} marked studied)
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/student/materials"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Lesson Reader</span>
                    </Link>
                    <Link
                      href="/student/schedule"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <span>View Schedule</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
