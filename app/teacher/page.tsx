'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Headphones, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { formatShortDateLabel, getSubmissionDate } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TeacherSubmissionBreakdown } from '@/features/teacher/TeacherSubmissionBreakdown';

export default function TeacherOverviewPage() {
  const {
    activeTeacher,
    batches,
    students,
    submissions,
    recitalSessions,
    examinations,
  } = useSabeel();

  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );
  const assignedStudents = students.filter((s) =>
    activeTeacher.assignedBatchIds.includes(s.batchId)
  );
  const pendingSubmissions = submissions
    .filter(
      (s) =>
        activeTeacher.assignedBatchIds.includes(s.batchId) &&
        (s.status === 'submitted' || s.status === 'pending_review')
    )
    .slice()
    .sort((a, b) => {
      const da = getSubmissionDate(a) ?? '';
      const db = getSubmissionDate(b) ?? '';
      return db.localeCompare(da);
    });
  const followUpSubmissions = submissions.filter(
    (s) =>
      activeTeacher.assignedBatchIds.includes(s.batchId) &&
      (s.status === 'correction_needed' || s.status === 'resubmission_required')
  );
  const upcomingRecitals = recitalSessions.filter(
    (r) =>
      activeTeacher.assignedBatchIds.includes(r.batchId) &&
      r.participationStatus === 'scheduled'
  );
  const upcomingExams = examinations.filter(
    (e) =>
      activeTeacher.assignedBatchIds.includes(e.batchId) &&
      e.availabilityStatus !== 'completed'
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            {activeTeacher.title} · {activeTeacher.timeZone}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            {activeTeacher.fullName}
          </h1>
          <p className="text-sm text-[#525D56]">
            Managing {assignedBatches.length} cohorts ({assignedStudents.length} tracked students)
            across Daily Thathbeet, New Memorization, recitals, and examinations.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E7E9E3] shrink-0">
          <div>
            <p className="text-xs text-[#737B75]">Assigned Batches</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#173D35]">
              {assignedBatches.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Pending Review</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#B4690E]">
              {pendingSubmissions.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Corrections Active</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#B42318]">
              {followUpSubmissions.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Upcoming Recitals</p>
            <p className="text-lg font-semibold font-mono-tabular text-[#202923]">
              {upcomingRecitals.length}
            </p>
          </div>
        </div>
      </div>

      <TeacherSubmissionBreakdown />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Audio Submissions Awaiting Review"
            subtitle="Listen and issue acceptance or correction notes"
            action={
              <Link
                href="/teacher/audio-review"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#173D35] hover:underline"
              >
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Review Workspace</span>
              </Link>
            }
          />
          <div className="mt-4 divide-y divide-[#E7E9E3]">
            {pendingSubmissions.length === 0 ? (
              <p className="text-sm text-[#737B75] py-4">
                All submitted audio recordings have been reviewed.
              </p>
            ) : (
              pendingSubmissions.map((sub) => {
                const student = students.find((st) => st.id === sub.studentId);
                const subDate = getSubmissionDate(sub);
                return (
                  <div
                    key={sub.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#202923] truncate">
                        {student?.fullName ?? 'Student'} · {sub.portionLabel}
                      </p>
                      <p className="text-xs text-[#737B75] mt-0.5">
                        {subDate ? `${formatShortDateLabel(subDate)} · ` : ''}
                        {sub.mutoonTitle} · {sub.category.replace('_', ' ')} ·{' '}
                        <span className="font-mono-tabular">{sub.durationSeconds}s</span>
                      </p>
                    </div>
                    <StatusBadge status={sub.status} />
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E7E9E3] flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link href="/teacher/daily-submissions" className="text-[#173D35] hover:underline">
              Daily Thathbeet Queue
            </Link>
            <Link href="/teacher/new-memorization" className="text-[#173D35] hover:underline">
              New Memorization Queue
            </Link>
            <Link href="/teacher/feedback" className="text-[#173D35] hover:underline">
              Corrections &amp; Resubmissions
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Assigned Batches &amp; Live Sessions"
            action={
              <Link
                href="/teacher/batches"
                className="text-xs font-medium text-[#173D35] hover:underline"
              >
                View All Batches
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {assignedBatches.map((batch) => (
              <div
                key={batch.id}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono-tabular text-[#737B75]">{batch.code}</span>
                  <StatusBadge status={batch.status} />
                </div>
                <p className="text-sm font-semibold text-[#202923]">{batch.name}</p>
                <div className="flex items-center justify-between text-xs text-[#737B75] pt-1">
                  <span>
                    {batch.studentCount} students · Weekly Thathbeet:{' '}
                    {batch.weeklyThathbeetEnabled ? 'Active' : 'Paused'}
                  </span>
                  <Link
                    href="/teacher/students"
                    className="inline-flex items-center gap-1 text-[#173D35] font-medium hover:underline"
                  >
                    <span>Roster</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-[#E7E9E3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#525D56]">
              <Link
                href="/teacher/materials"
                className="inline-flex items-center gap-1.5 text-[#173D35] font-medium hover:underline"
              >
                <span>Push Weekly Portions</span>
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </Link>
              <Link
                href="/teacher/recitals"
                className="inline-flex items-center gap-1.5 text-[#173D35] font-medium hover:underline"
              >
                <Video className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{upcomingRecitals.length} Upcoming Recitals</span>
              </Link>
              <Link
                href="/teacher/examinations"
                className="inline-flex items-center gap-1.5 text-[#173D35] font-medium hover:underline"
              >
                <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{upcomingExams.length} Active Examinations</span>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
