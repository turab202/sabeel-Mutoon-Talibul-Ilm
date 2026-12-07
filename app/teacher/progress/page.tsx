'use client';

import React, { useMemo, useState } from 'react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';

export default function TeacherProgressPage() {
  const { activeTeacher, batches, students, submissions, courses } = useSabeel();

  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );
  const [selectedBatchId, setSelectedBatchId] = useState<string>('all');

  const visibleStudents = useMemo(() => {
    return students.filter((st) => {
      if (!activeTeacher.assignedBatchIds.includes(st.batchId)) return false;
      if (selectedBatchId !== 'all' && st.batchId !== selectedBatchId) return false;
      return true;
    });
  }, [students, activeTeacher.assignedBatchIds, selectedBatchId]);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Memorization Analytics</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Student Progress
          </h1>
          <p className="text-sm text-[#525D56]">
            Track completion ratios, Daily Thathbeet consistency, and accepted vs correction counts
            across your cohorts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          <button
            type="button"
            onClick={() => setSelectedBatchId('all')}
            className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
              selectedBatchId === 'all'
                ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                : 'text-[#525D56] hover:text-[#202923]'
            }`}
          >
            All Assigned
          </button>
          {assignedBatches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBatchId(b.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                selectedBatchId === b.id
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              {b.code}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleStudents.map((st) => {
          const batch = batches.find((b) => b.id === st.batchId);
          const studentSubs = submissions.filter((s) => s.studentId === st.id);
          const acceptedCount = studentSubs.filter((s) => s.status === 'accepted').length;
          const correctionCount = studentSubs.filter(
            (s) => s.status === 'correction_needed' || s.status === 'resubmission_required'
          ).length;
          const pct = Math.round((st.completedAssignments / st.totalAssigned) * 100);
          const activeCourse = courses.find(
            (c) => c.batchId === st.batchId && c.status === 'active'
          );

          return (
            <Card key={st.id}>
              <CardHeader
                title={st.fullName}
                subtitle={`${batch?.code ?? ''} · ${activeCourse?.title ?? 'Active Track'}`}
                action={
                  <span className="font-mono-tabular text-sm font-semibold text-[#173D35]">
                    {pct}%
                  </span>
                }
              />

              <div className="mt-4 space-y-4">
                <div className="w-full h-2 bg-[#EFECE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#173D35] rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs pt-1">
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-[#737B75]">Daily Streak</p>
                    <p className="font-mono-tabular text-sm font-semibold text-[#202923] mt-0.5">
                      {st.dailyThathbeetStreak} days
                    </p>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-[#737B75]">Accepted</p>
                    <p className="font-mono-tabular text-sm font-semibold text-[#1E6B4B] mt-0.5">
                      {acceptedCount}
                    </p>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-[#737B75]">Needs Correction</p>
                    <p className="font-mono-tabular text-sm font-semibold text-[#B4690E] mt-0.5">
                      {correctionCount}
                    </p>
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
