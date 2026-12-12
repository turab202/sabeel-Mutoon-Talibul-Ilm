'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Examination } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExamCard, StudentExamRow } from './ExamCard';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function StudentExaminationsPage() {
  const {
    activeStudentBatch,
    examinations,
    mutoon,
    markWrittenExamSubmitted,
  } = useSabeel();

  const [typeFilter, setTypeFilter] = useState<'all' | 'oral' | 'written'>('all');
  const [confirmExam, setConfirmExam] = useState<Examination | null>(null);
  const [apiExams, setApiExams] = useState<StudentExamRow[] | null>(null);

  useEffect(() => {
    if (isMock) return;
    fetch('/api/student/examinations')
      .then((r) => r.json())
      .then((data) => setApiExams(Array.isArray(data) ? data : (data?.data ?? [])))
      .catch(() => setApiExams([]));
  }, []);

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
    if (!isMock) {
      const rows = apiExams ?? [];
      return typeFilter === 'all' ? rows : rows.filter((e) => e.type === typeFilter);
    }
    if (typeFilter === 'all') return studentExams;
    return studentExams.filter((e) => e.type === typeFilter);
  }, [studentExams, typeFilter, apiExams]);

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
            Each Mutoon book has one Written Exam and one Oral Exam (Zoom) held upon completing the book.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'oral', label: 'Oral (Zoom)' },
              { id: 'written', label: 'Written' },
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

      {!isMock && apiExams === null ? (
        <div className="text-sm text-[#737B75] py-8 text-center">Loading examinations…</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No examinations scheduled in this category"
          description="Scheduled oral slots and written assessments for your batch will appear here."
        />
      ) : (
        <div className="space-y-4">
          {!isMock
            ? (filtered as StudentExamRow[]).map((exam) => (
                <ExamCard
                  key={exam.id}
                  exam={exam}
                  matn={mutoon.find((m) => m.id === exam.mutoonId)}
                />
              ))
            : (filtered as Examination[]).map((exam) => {
                const matn = mutoon.find((m) => m.id === exam.mutoonId);
                return (
                  <Card key={exam.id}>
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                          <span className="font-medium text-[#173D35]">
                            {exam.type === 'oral'
                              ? 'Oral Examination (Zoom)'
                              : 'Written Examination (Google Form)'}
                          </span>
                          {matn && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{matn.title}</span>
                            </>
                          )}
                        </div>
                        <h2 className="text-lg font-semibold text-[#202923]">{exam.title}</h2>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#525D56]">
                          <span className="font-mono-tabular">{exam.scheduledDate}</span>
                          <span>Slot: {exam.timeSlot}</span>
                          <span>TZ: {exam.timeZone}</span>
                        </div>
                        {exam.scoreLabel && (
                          <p className="text-sm font-semibold font-mono-tabular text-[#1E6B4B]">
                            Score: {exam.scoreLabel}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
                        <StatusBadge status={exam.availabilityStatus as Parameters<typeof StatusBadge>[0]['status']} />
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.type === 'oral' && exam.zoomLink && (
                            <a
                              href={exam.zoomLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
                            >
                              Open Zoom Slot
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
                                Open Google Form
                              </a>
                              {exam.availabilityStatus === 'open' &&
                                exam.submissionStatus === 'not_started' && (
                                  <Button size="sm" onClick={() => setConfirmExam(exam)}>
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
