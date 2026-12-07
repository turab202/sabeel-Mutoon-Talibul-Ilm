'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';

export default function StudentCoursesPage() {
  const { activeStudentBatch, courses, mutoon, teachers, lessons, completedLessonIds } =
    useSabeel();

  const studentCourses = workspaceService.getStudentCourses(
    courses,
    activeStudentBatch.id
  );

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
