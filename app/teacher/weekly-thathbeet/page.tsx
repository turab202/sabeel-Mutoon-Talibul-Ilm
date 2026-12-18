'use client';

import React from 'react';
import { Info } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherProgress } from '@/hooks/teacher/useTeacherProgress';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function MockWeeklyThathbeetPage() {
  const { activeTeacher, batches, mutoon } = useSabeel();
  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-[#173D35]">
            Completed Courses — Weekly Thathbeet Full Recording Policy (No Exams)
          </p>
          <p className="text-[#525D56]">
            Weekly Thathbeet applies only to batches with completed Mutoon books. Completed courses
            do not have written or oral exams — students submit full-book audio recordings of each
            completed Matn under Weekly Thathbeet.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {assignedBatches.map((batch) => {
              const completedTitles = batch.completedMutoonIds
                .map((id) => mutoon.find((m) => m.id === id)?.title)
                .filter(Boolean);
              return (
                <div
                  key={batch.id}
                  className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg px-4 py-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-[#202923]">
                      {batch.code} · {batch.level}
                    </span>
                    <span
                      className={`font-medium ${
                        batch.weeklyThathbeetEnabled ? 'text-[#1E6B4B]' : 'text-[#737B75]'
                      }`}
                    >
                      {batch.weeklyThathbeetEnabled ? 'Weekly Thathbeet Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-[#525D56]">
                    {batch.weeklyThathbeetEnabled
                      ? `Completed Mutoon: ${completedTitles.join(', ')}`
                      : 'No completed Mutoon yet — students submit Daily Thathbeet and New Memorization only.'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <TeacherSubmissionReviewWorkspace
        fixedCategory="weekly_thathbeet"
        title="Weekly Thathbeet Participation"
        subtitle="Track weekly full-book revision submissions only for assigned cohorts with completed Mutoon books. Memorization is checked during live recitals."
      />
    </div>
  );
}

function RealWeeklyThathbeetPage() {
  const progressQuery = useTeacherProgress({ pageSize: 100 });

  if (progressQuery.isLoading) {
    return <QuerySkeleton text="جارٍ تحميل بيانات المشاركة…" />;
  }
  if (progressQuery.error) {
    return (
      <QueryError
        error={progressQuery.error}
        onRetry={() => { void progressQuery.refetch(); }}
      />
    );
  }

  const data = progressQuery.data;
  const batches = data?.batches ?? [];
  const summary = data?.summary;
  const students = data?.students ?? [];

  // Count students who have submitted weekly thathbeet (submittedCount > 0 as a proxy)
  const weeklyCount = students.filter((s) => s.submittedCount > 0).length;

  return (
    <div className="space-y-6">
      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-[#173D35]">
            Completed Courses — Weekly Thathbeet Full Recording Policy (No Exams)
          </p>
          <p className="text-[#525D56]">
            Weekly Thathbeet applies only to batches with completed Mutoon books. Completed courses
            do not have written or oral exams — students submit full-book audio recordings of each
            completed Matn under Weekly Thathbeet.
          </p>
          {batches.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {batches.map((batch) => (
                <div
                  key={batch.id}
                  className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg px-4 py-3 text-xs space-y-1"
                >
                  <span className="font-mono-tabular font-semibold text-[#202923]">
                    {batch.code} — {batch.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {summary && (
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#173D35]">
            Weekly Thathbeet Participation
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
              <p className="text-2xl font-bold text-[#173D35]">{summary.totalStudents}</p>
              <p className="text-xs text-[#737B75] mt-1">Total Students</p>
            </div>
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
              <p className="text-2xl font-bold text-[#173D35]">{weeklyCount}</p>
              <p className="text-xs text-[#737B75] mt-1">Submitted This Week</p>
            </div>
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
              <p className="text-2xl font-bold text-[#1E6B4B]">{summary.activeStreaks}</p>
              <p className="text-xs text-[#737B75] mt-1">Active Streaks</p>
            </div>
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
              <p className="text-2xl font-bold text-[#B4690E]">{summary.needsAttention}</p>
              <p className="text-xs text-[#737B75] mt-1">Needs Attention</p>
            </div>
          </div>

          {students.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E7E9E3] text-left">
                    <th className="pb-2 text-xs font-medium text-[#737B75]">Student</th>
                    <th className="pb-2 text-xs font-medium text-[#737B75]">Batch</th>
                    <th className="pb-2 text-xs font-medium text-[#737B75] text-center">Submitted</th>
                    <th className="pb-2 text-xs font-medium text-[#737B75] text-center">Progress</th>
                    <th className="pb-2 text-xs font-medium text-[#737B75] text-center">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E9E3]">
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td className="py-2.5 font-medium text-[#202923]">{student.fullName}</td>
                      <td className="py-2.5 text-xs font-mono-tabular text-[#737B75]">
                        {student.batchCode}
                      </td>
                      <td className="py-2.5 text-center text-[#525D56]">
                        {student.submittedCount}/{student.totalAssigned}
                      </td>
                      <td className="py-2.5 text-center">
                        <span
                          className={`text-xs font-medium ${
                            student.progressPercentage >= 80
                              ? 'text-[#1E6B4B]'
                              : student.progressPercentage >= 50
                              ? 'text-[#B4690E]'
                              : 'text-[#B42318]'
                          }`}
                        >
                          {student.progressPercentage}%
                        </span>
                      </td>
                      <td className="py-2.5 text-center text-[#525D56]">
                        {student.dailyThathbeetStreak}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TeacherWeeklyThathbeetPage() {
  if (isMock) return <MockWeeklyThathbeetPage />;
  return <RealWeeklyThathbeetPage />;
}
