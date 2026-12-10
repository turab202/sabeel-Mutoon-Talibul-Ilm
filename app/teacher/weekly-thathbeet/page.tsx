'use client';

import React from 'react';
import { Info } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherWeeklyThathbeetPage() {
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
