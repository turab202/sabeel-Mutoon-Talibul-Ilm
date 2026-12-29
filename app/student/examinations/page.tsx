'use client';

import React, { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentExaminations } from '@/hooks/student/useStudentExaminations';
import { ExamCard, type StudentExamRow } from './ExamCard';
import type { ApiStudentExaminationRow } from '@/types/api';

function toExamRow(row: ApiStudentExaminationRow): StudentExamRow {
  return {
    id: row.id,
    batchId: row.batchId,
    mutoonId: row.mutoonId,
    title: row.title,
    type: row.type,
    scheduledDate: row.scheduledDate,
    timeSlot: row.timeSlot,
    timeZone: row.timeZone,
    zoomLink: row.zoomLink,
    googleFormUrl: row.googleFormUrl,
    availabilityStatus: row.availabilityStatus,
    submissionStatus: row.session
      ? (row.session.status === 'graded' ? 'graded' : 'submitted')
      : 'not_started',
    eligibility: row.eligibility,
    paper: row.paper,
    session: row.session,
  };
}

export default function StudentExaminationsPage() {
  const batchQ = useStudentBatch();
  const examsQ = useStudentExaminations();
  const [typeFilter, setTypeFilter] = useState<'all' | 'oral' | 'written'>('all');

  const exams = useMemo(() => (examsQ.data ?? []).map(toExamRow), [examsQ.data]);
  const filtered = useMemo(() => {
    if (typeFilter === 'all') return exams;
    return exams.filter((e) => e.type === typeFilter);
  }, [exams, typeFilter]);

  if (batchQ.error ?? examsQ.error) {
    const e = batchQ.error ?? examsQ.error;
    return <QueryError error={e!} onRetry={() => void examsQ.refetch()} />;
  }
  if (batchQ.isLoading || examsQ.isLoading) {
    return <QuerySkeleton text="Loading your examinations…" />;
  }

  const batchCode = batchQ.data?.code ?? '';

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Assessments · {batchCode}</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Oral &amp; Written Examinations
          </h1>
          <p className="text-sm text-[#525D56]">
            Each Mutoon book has one Written Exam (in-app, timed) and one Oral Exam (Zoom) held
            upon completing the book.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'oral', label: 'Oral (Zoom)' },
              { id: 'written', label: 'Written (in-app)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                typeFilter === tab.id
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {filtered.length === 0 ? (
        <EmptyState
          title="No examinations scheduled in this category"
          description="Scheduled Zoom oral slots and in-app written assessments for your batch will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((exam) => (
            <ExamCard key={exam.id} exam={exam} />
          ))}
        </div>
      )}
    </div>
  );
}
