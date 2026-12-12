'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, PenSquare } from 'lucide-react';
import Link from 'next/link';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { ExamPaper } from '@/types/exam';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { CreateExaminationModal } from './CreateExaminationModal';
import { ResultsPanel } from './ResultsPanel';
import { EligibilityPanel } from './EligibilityPanel';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function AdminExaminationsPage() {
  const { batches, mutoon, examinations: mockExaminations } = useSabeel();

  const [realExaminations, setRealExaminations] = useState<any[]>([]);
  const [papers, setPapers] = useState<ExamPaper[]>([]);
  const [loading, setLoading] = useState(!isMock);
  const [createOpen, setCreateOpen] = useState(false);
  const [resultsForPaperId, setResultsForPaperId] = useState<string | null>(null);
  const [eligibilityForPaperId, setEligibilityForPaperId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const examinations = isMock ? mockExaminations : realExaminations;

  useEffect(() => {
    if (isMock) return;
    Promise.all([
      fetch('/api/admin/examinations').then((r) => r.json()),
      fetch('/api/admin/exam-papers').then((r) => r.json()),
    ])
      .then(([exams, paps]) => {
        setRealExaminations(Array.isArray(exams) ? exams : exams.examinations ?? []);
        setPapers(Array.isArray(paps) ? paps : paps.papers ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const paperByExamId = useMemo(() => {
    const map = new Map<string, ExamPaper>();
    papers.forEach((p) => { if (p.examinationId) map.set(p.examinationId, p); });
    return map;
  }, [papers]);

  const handleCreated = (exam: any) => {
    setRealExaminations((prev) => [exam, ...prev]);
    setNotice(`Scheduled examination "${exam.title}".`);
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#737B75]">Loading…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Program Examinations · Native Exam System</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Examination Management</h1>
          <p className="text-sm text-[#525D56]">Schedule, build, and manage examinations across all batches.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <CalendarPlus className="w-4 h-4" />
          <span>Schedule Exam</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {isMock && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56]">
          <strong className="text-[#173D35]">Demo mode:</strong> Results and Eligibility panels are disabled. Build Questions links to the Exam Builder page.
        </div>
      )}

      {examinations.length === 0 ? (
        <EmptyState
          title="No examinations scheduled"
          description="Schedule the first examination for a batch."
          action={<Button onClick={() => setCreateOpen(true)}>Schedule Exam</Button>}
        />
      ) : (
        <div className="space-y-4">
          {examinations.map((exam) => {
            const batch = batches.find((b) => b.id === exam.batchId);
            const matn = mutoon.find((m) => m.id === exam.mutoonId);
            const paper = paperByExamId.get(exam.id) ?? null;

            return (
              <Card key={exam.id}>
                <CardHeader
                  title={exam.title}
                  subtitle={`${batch?.code ?? exam.batchId ?? ''} · ${matn?.title ?? ''} · ${exam.type === 'oral' ? 'Oral' : 'Written'}`}
                  action={<StatusBadge status={exam.availabilityStatus ?? 'scheduled'} />}
                />

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
                    <div>
                      <p className="text-xs text-[#737B75]">Date</p>
                      <p className="font-mono-tabular font-medium text-[#202923]">{exam.scheduledDate ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#737B75]">Time Window</p>
                      <p className="font-medium text-[#202923]">{exam.timeSlot ?? '—'} {exam.timeZone ? `(${exam.timeZone})` : ''}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#737B75]">Type</p>
                      <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded ${exam.type === 'written' ? 'bg-[#F2F6F8] text-[#3B5B6D] border border-[#CBD8DF]' : 'bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]'}`}>
                        {exam.type === 'written' ? 'Written' : 'Oral'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {exam.type === 'written' && (
                      <Link href={`/admin/exam-builder?examId=${exam.id}`}>
                        <Button size="sm" variant="outline">
                          <PenSquare className="w-3.5 h-3.5" />
                          Build Questions
                        </Button>
                      </Link>
                    )}
                    {!isMock && paper && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setResultsForPaperId(paper.id)}>
                          View Results
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEligibilityForPaperId(paper.id)}>
                          Eligibility
                        </Button>
                      </>
                    )}
                    {isMock && paper === null && exam.type === 'written' && (
                      <span className="text-xs text-[#737B75]">Results &amp; Eligibility available in live mode.</span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <CreateExaminationModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        batches={batches}
        mutoon={mutoon}
        onCreated={handleCreated}
      />

      {resultsForPaperId && (
        <ResultsPanel paperId={resultsForPaperId} onClose={() => setResultsForPaperId(null)} />
      )}
      {eligibilityForPaperId && (
        <EligibilityPanel paperId={eligibilityForPaperId} onClose={() => setEligibilityForPaperId(null)} />
      )}
    </div>
  );
}
