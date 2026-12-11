'use client';

import React, { useMemo, useState } from 'react';
import { Award, Eye, Lock, ShieldCheck } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { ResultType, StudentResultRecord } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';

const RESULT_TYPE_LABELS: Record<ResultType, string> = {
  weekly_result: 'Weekly Result',
  assessment_result: 'Assessment Result',
  final_result: 'Final Result',
};

export default function StudentResultsPage() {
  const {
    activeStudent,
    activeStudentBatch,
    studentResults,
    batches,
    scoringConfigs,
  } = useSabeel();

  const [typeFilter, setTypeFilter] = useState<'all' | ResultType>('all');
  const [selectedResult, setSelectedResult] = useState<StudentResultRecord | null>(null);

  const myResults = useMemo(
    () => workspaceService.getPrivateStudentResults(studentResults, activeStudent.id),
    [studentResults, activeStudent.id]
  );

  const filteredResults = useMemo(() => {
    if (typeFilter === 'all') return myResults;
    return myResults.filter((r) => r.resultType === typeFilter);
  }, [myResults, typeFilter]);

  const batchConfig = scoringConfigs.find((c) => c.batchId === activeStudentBatch.id);
  const passThresholdPct = batchConfig?.examPassPercentage ?? 70;
  const maxWritten = batchConfig?.maxWrittenExam ?? 20;
  const maxOral = batchConfig?.maxOralExam ?? 10;
  const maxCombined = maxWritten + maxOral;
  const minPassingMarks = Math.ceil((passThresholdPct / 100) * maxCombined);

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <Lock className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
            <span>Private Student Record · {activeStudent.fullName}</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">My Results</h1>
          <p className="text-sm text-[#525D56]">
            Only your own published assessment and final results are visible here. Other students&apos;
            marks and totals are strictly private.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          {(
            [
              { id: 'all', label: 'All Results' },
              { id: 'final_result', label: 'Final Results' },
              { id: 'assessment_result', label: 'Assessments' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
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

      {/* Exam Passing Policy Note */}
      <div className="border-l-4 border-[#C6A66B] bg-[#FAF8F2] px-4 py-3 flex items-start gap-3 text-xs text-[#525D56]">
        <ShieldCheck className="w-4 h-4 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#202923]">Examination Passing Policy ({activeStudentBatch.code}):</strong>{' '}
          Written Exam ({maxWritten} marks) + Oral Exam ({maxOral} marks) = {maxCombined} combined
          exam marks. Passing requires at least{' '}
          <strong className="text-[#173D35]">
            {passThresholdPct}% ({minPassingMarks}/{maxCombined})
          </strong>{' '}
          on the combined examination, tracked separately from your overall course marksheet total.
        </p>
      </div>

      {filteredResults.length === 0 ? (
        <EmptyState
          title="No published results yet"
          description="Your published module assessments and final Mutoon marksheets will appear here once released by your teacher."
        />
      ) : (
        <div className="space-y-4">
          {filteredResults.map((res) => {
            const batch = batches.find((b) => b.id === res.batchId);
            return (
              <section key={res.id} className="border-y border-[#E7E9E3] py-4">
                <CardHeader
                  title={res.mutoonTitle}
                  subtitle={`${batch?.code ?? ''} · ${RESULT_TYPE_LABELS[res.resultType]} · Published ${res.publishedAt ?? '—'}`}
                  action={
                    <div className="flex items-center gap-2.5">
                      <StatusBadge status={res.examPassStatus} />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedResult(res)}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View Breakdown</span>
                      </Button>
                    </div>
                  }
                />

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-xs text-[#737B75]">Daily Thathbeet</p>
                    <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                      {res.thathbeetMarks ?? '—'}
                    </p>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-xs text-[#737B75]">New Memorization</p>
                    <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                      {res.newMemorizationMarks ?? '—'}
                    </p>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-xs text-[#737B75]">Live Recital</p>
                    <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                      {res.liveRecitalMarks ?? '—'}
                    </p>
                  </div>
                  {res.weeklyThathbeetMarks !== null && (
                    <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                      <p className="text-xs text-[#737B75]">Weekly Thathbeet</p>
                      <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                        {res.weeklyThathbeetMarks}
                      </p>
                    </div>
                  )}
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-xs text-[#737B75]">Exam (Written + Oral)</p>
                    <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                      {res.combinedExamScore !== null
                        ? `${res.combinedExamScore}/${res.maxCombinedExamScore} (${res.examPercentage}%)`
                        : 'Pending'}
                    </p>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    <p className="text-xs text-[#737B75]">Overall Total</p>
                    <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                      {res.totalMarks} / {res.maxTotalMarks}
                    </p>
                  </div>
                </div>

                {res.teacherRemarks && (
                  <p className="mt-4 text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">
                    <strong className="text-[#202923]">Teacher Remarks:</strong> {res.teacherRemarks}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedResult)}
        onClose={() => setSelectedResult(null)}
        title={selectedResult?.mutoonTitle ?? 'Result Details'}
        description={
          selectedResult
            ? `${RESULT_TYPE_LABELS[selectedResult.resultType]} · Published ${selectedResult.publishedAt ?? '—'} by ${selectedResult.publishedBy}`
            : undefined
        }
      >
        {selectedResult && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#E7E9E3] border border-[#E7E9E3] rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAF8F2]">
                <span className="font-medium text-[#202923]">Coursework Categories</span>
                <span className="text-xs text-[#737B75]">Score</span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#525D56]">Thathbeet</span>
                <span className="font-mono-tabular font-medium text-[#202923]">
                  {selectedResult.thathbeetMarks ?? 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#525D56]">New Memorization</span>
                <span className="font-mono-tabular font-medium text-[#202923]">
                  {selectedResult.newMemorizationMarks ?? 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#525D56]">
                  Live Recital
                  {selectedResult.liveRecitalSessionsAttended !== undefined
                    ? ` (${selectedResult.liveRecitalSessionsAttended} sessions)`
                    : ''}
                </span>
                <span className="font-mono-tabular font-medium text-[#202923]">
                  {selectedResult.liveRecitalMarks ?? 'N/A'}
                </span>
              </div>
              {selectedResult.weeklyThathbeetMarks !== null && (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[#525D56]">Weekly Thathbeet</span>
                  <span className="font-mono-tabular font-medium text-[#202923]">
                    {selectedResult.weeklyThathbeetMarks}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#FAF8F2]">
                <span className="font-semibold text-[#202923]">Overall Marksheet Total</span>
                <span className="font-mono-tabular font-semibold text-[#173D35]">
                  {selectedResult.totalMarks} / {selectedResult.maxTotalMarks}
                </span>
              </div>
            </div>

            <div className="border border-[#E7E9E3] rounded-lg p-4 space-y-2.5 bg-[#FAF8F2]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#173D35]">
                  <Award className="w-4 h-4" aria-hidden="true" />
                  <span>Examination Component ({passThresholdPct}% Pass Rule)</span>
                </span>
                <StatusBadge status={selectedResult.examPassStatus} />
              </div>
              <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
                <div>
                  <p className="text-[#737B75]">Written Exam</p>
                  <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                    {selectedResult.writtenExamMarks ?? '—'} / {maxWritten}
                  </p>
                </div>
                <div>
                  <p className="text-[#737B75]">Oral Exam</p>
                  <p className="font-mono-tabular font-semibold text-[#202923] mt-0.5">
                    {selectedResult.oralExamMarks ?? '—'} / {maxOral}
                  </p>
                </div>
                <div>
                  <p className="text-[#737B75]">Combined Score</p>
                  <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                    {selectedResult.combinedExamScore ?? '—'} / {selectedResult.maxCombinedExamScore}{' '}
                    ({selectedResult.examPercentage ?? 0}%)
                  </p>
                </div>
              </div>
            </div>

            {selectedResult.teacherRemarks && (
              <div className="text-xs text-[#525D56] leading-relaxed">
                <strong className="text-[#202923]">Teacher Remarks: </strong>
                {selectedResult.teacherRemarks}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
