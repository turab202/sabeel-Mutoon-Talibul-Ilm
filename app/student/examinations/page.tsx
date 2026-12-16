'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, CheckCircle2, ClipboardCheck, ExternalLink, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Examination } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentExaminations } from '@/hooks/student/useStudentExaminations';
import { useStudentMutoon } from '@/hooks/student/useStudentMutoon';
import type { ApiStudentExaminationRow } from '@/types/api';
import { ExamCard, type StudentExamRow } from './ExamCard';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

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
    zoomLink: row.zoomLink ?? undefined,
    googleFormUrl: row.googleFormUrl ?? undefined,
    availabilityStatus: row.availabilityStatus,
    submissionStatus: row.session
      ? row.session.status === 'graded'
        ? 'graded'
        : 'submitted'
      : 'not_started',
    eligibility: row.eligibility,
    paper: row.paper,
    session: row.session,
  };
}

function RealExaminationsList({ batchCode }: { batchCode: string }) {
  const examsQ = useStudentExaminations();
  const [typeFilter, setTypeFilter] = useState<'all' | 'oral' | 'written'>('all');

  const exams = useMemo(
    () => (examsQ.data ?? []).map(toExamRow),
    [examsQ.data]
  );
  const filtered = useMemo(() => {
    if (typeFilter === 'all') return exams;
    return exams.filter((e) => e.type === typeFilter);
  }, [exams, typeFilter]);

  if (examsQ.error) {
    return <QueryError error={examsQ.error} onRetry={() => void examsQ.refetch()} />;
  }
  if (examsQ.isLoading) {
    return <QuerySkeleton text="Loading your examinations…" />;
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Assessments · {batchCode}
          </p>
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

export default function StudentExaminationsPage() {
  const {
    activeStudentBatch,
    examinations,
    mutoon,
    markWrittenExamSubmitted,
  } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const mutoonQ = useStudentMutoon({ enabled: !isMock });

  const [typeFilter, setTypeFilter] = useState<'all' | 'oral' | 'written'>('all');
  const [confirmExam, setConfirmExam] = useState<Examination | null>(null);

  const studentExams = useMemo(
    () =>
      workspaceService.getStudentExaminations(
        examinations,
        activeStudentBatch.id,
        activeStudentBatch.completedMutoonIds
      ),
    [examinations, activeStudentBatch.id, activeStudentBatch.completedMutoonIds]
  );

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return studentExams;
    return studentExams.filter((e) => e.type === typeFilter);
  }, [studentExams, typeFilter]);

  if (!isMock) {
    if (batchQ.error) {
      return <QueryError error={batchQ.error} onRetry={() => void batchQ.refetch()} />;
    }
    if (batchQ.isLoading || mutoonQ.isLoading) {
      return <QuerySkeleton text="Loading your examinations…" />;
    }
    return <RealExaminationsList batchCode={batchQ.data?.code ?? ''} />;
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Assessments · {activeStudentBatch.code}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Oral &amp; Written Examinations
          </h1>
          <p className="text-sm text-[#525D56]">
            Each Mutoon book has one Written Exam (Google Form, 20 marks) and one Oral Exam (Zoom,
            10 marks) held upon completing the book.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'oral', label: 'Oral (Zoom)' },
              { id: 'written', label: 'Written (Forms)' },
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

      {activeStudentBatch.completedMutoonIds.length > 0 && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56]">
          <strong className="text-[#173D35]">Completed Courses Policy:</strong> Previously completed
          Mutoon books have no examinations — they are maintained strictly by submitting full-book
          audio recordings in{' '}
          <Link href="/student/weekly-thathbeet" className="text-[#173D35] font-semibold underline">
            Weekly Thathbeet
          </Link>
          .
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No examinations scheduled in this category"
          description="Scheduled Zoom oral slots and Google Form written assessments for your batch will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((exam) => {
            const matn = mutoon.find((m) => m.id === exam.mutoonId);

            return (
              <Card key={exam.id}>
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#173D35]">
                        {exam.type === 'oral' ? (
                          <Video className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {exam.type === 'oral'
                            ? 'Oral Examination (Zoom)'
                            : 'Written Examination (Google Form)'}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{matn?.title}</span>
                    </div>

                    <h2 className="text-lg font-semibold text-[#202923]">{exam.title}</h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#525D56]">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-[#737B75]" aria-hidden="true" />
                        <span className="font-mono-tabular">{exam.scheduledDate}</span>
                      </span>
                      <span>Window / Slot: {exam.timeSlot}</span>
                      <span>Time Zone: {exam.timeZone}</span>
                    </div>

                    {exam.scoreLabel && (
                      <div className="pt-2">
                        <p className="text-sm font-semibold font-mono-tabular text-[#1E6B4B]">
                          Score: {exam.scoreLabel}
                        </p>
                      </div>
                    )}

                    {exam.teacherFeedback && (
                      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 text-xs text-[#525D56]">
                        <span className="font-semibold text-[#202923]">Examiner Notes: </span>
                        {exam.teacherFeedback}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={exam.availabilityStatus} />
                      {exam.submissionStatus === 'submitted' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1E6B4B]">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Submitted</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {exam.type === 'oral' && exam.zoomLink && (
                        <a
                          href={exam.zoomLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
                        >
                          <span>Open Zoom Slot</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}

                      {exam.type === 'written' && exam.googleFormUrl && (
                        <>
                          <a
                            href={exam.googleFormUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED] whitespace-nowrap"
                          >
                            <span>Open Google Form</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                          {exam.availabilityStatus === 'open' &&
                            exam.submissionStatus === 'not_started' && (
                              <Button
                                size="sm"
                                onClick={() => setConfirmExam(exam)}
                              >
                                Mark Form Submitted
                              </Button>
                            )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmExam)}
        onClose={() => setConfirmExam(null)}
        onConfirm={() => {
          if (confirmExam) markWrittenExamSubmitted(confirmExam.id);
        }}
        title="Confirm Written Examination Submission"
        message="Confirm that you have completed and submitted the Google Form for this written assessment. Your instructor will verify and record your final score."
        confirmLabel="Confirm Submitted"
      />
    </div>
  );
}
