'use client';

import React, { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle2, PenSquare, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { ExamPaper } from '@/types/exam';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { CreateExaminationModal } from './CreateExaminationModal';
import { ResultsPanel } from './ResultsPanel';
import { EligibilityPanel } from './EligibilityPanel';
import { apiFetch } from '@/lib/api-client';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';

type AvailabilityStatus = 'upcoming' | 'open' | 'completed';

interface ExamRow {
  id: string;
  batchId: string;
  mutoonId: string;
  title: string;
  type: 'oral' | 'written';
  scheduledDate: string;
  timeSlot: string;
  timeZone: string;
  zoomLink: string | null;
  availabilityStatus: AvailabilityStatus;
}

export default function AdminExaminationsPage() {
  const batchesQ = useAdminBatches();
  const mutoonQ = useAdminMutoon();
  const queryClient = useQueryClient();

  const examsQ = useQuery({
    queryKey: ['admin', 'examinations'],
    queryFn: () => apiFetch<ExamRow[]>('/api/admin/examinations'),
  });
  const papersQ = useQuery({
    queryKey: ['admin', 'exam-papers'],
    queryFn: () => apiFetch<ExamPaper[]>('/api/admin/exam-papers'),
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [resultsForPaperId, setResultsForPaperId] = useState<string | null>(null);
  const [eligibilityForPaperId, setEligibilityForPaperId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [statusChanging, setStatusChanging] = useState<string | null>(null);
  const [deletingExam, setDeletingExam] = useState<ExamRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const batches = batchesQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];
  const examinations = examsQ.data ?? [];
  const papers = papersQ.data ?? [];

  const paperByExamId = useMemo(() => {
    const map = new Map<string, ExamPaper>();
    papers.forEach((p) => { if (p.examinationId) map.set(p.examinationId, p); });
    return map;
  }, [papers]);

  const isLoading = batchesQ.isLoading || mutoonQ.isLoading || examsQ.isLoading || papersQ.isLoading;
  const loadError = batchesQ.error ?? mutoonQ.error ?? examsQ.error ?? papersQ.error;

  if (isLoading) return <QuerySkeleton text="Loading examinations…" />;
  if (loadError) return <QueryError error={loadError} onRetry={() => { void examsQ.refetch(); void papersQ.refetch(); }} />;

  const handleCreated = async (exam: ExamRow) => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'examinations'] });
    setNotice(`Scheduled examination "${exam.title}".`);
  };

  const handleStatusChange = async (examId: string, status: AvailabilityStatus) => {
    setStatusChanging(examId);
    try {
      await apiFetch(`/api/admin/examinations/${examId}`, {
        method: 'PATCH',
        body: { status },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'examinations'] });
      setNotice(`Examination status updated to "${status}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setStatusChanging(null);
    }
  };

  const handleDeleteExam = async () => {
    if (!deletingExam) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch(`/api/admin/examinations/${deletingExam.id}`, { method: 'DELETE' });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'examinations'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'exam-papers'] }),
      ]);
      setNotice(`Deleted examination "${deletingExam.title}" and its associated exam records.`);
      setDeletingExam(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete examination.');
    } finally {
      setDeleting(false);
    }
  };

  const statusActions = (exam: ExamRow, paper: ExamPaper | null) => {
    const busy = statusChanging === exam.id;
    if (exam.availabilityStatus === 'upcoming') {
      return (
        <Button
          size="sm"
          disabled={busy || (exam.type === 'written' && (!paper || paper.status !== 'published'))}
          onClick={() => void handleStatusChange(exam.id, 'open')}
          title={exam.type === 'written' && (!paper || paper.status !== 'published') ? 'Publish the exam paper first' : undefined}
        >
          {busy ? 'Opening…' : 'Open to Students'}
        </Button>
      );
    }
    if (exam.availabilityStatus === 'open') {
      return (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void handleStatusChange(exam.id, 'completed')}
        >
          {busy ? 'Closing…' : 'Close Examination'}
        </Button>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Program Examinations · Smart Exam System</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Examination Management</h1>
          <p className="text-sm text-[#525D56]">
            Schedule examinations, build question papers, manage eligibility, and view results.
          </p>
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

      {examinations.length === 0 ? (
        <EmptyState
          title="No examinations scheduled"
          description="Schedule the first examination for a batch. Written exams need a question paper built in the Exam Builder."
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
                  subtitle={`${batch?.code ?? '—'} · ${matn?.title ?? '—'} · ${exam.type === 'oral' ? 'Oral' : 'Written'}`}
                  action={<StatusBadge status={exam.availabilityStatus} />}
                />

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
                    <div>
                      <p className="text-xs text-[#737B75]">Date</p>
                      <p className="font-mono-tabular font-medium text-[#202923]">{exam.scheduledDate}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#737B75]">Time Window</p>
                      <p className="font-medium text-[#202923]">{exam.timeSlot} {exam.timeZone ? `(${exam.timeZone})` : ''}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#737B75]">Paper Status</p>
                      {exam.type === 'written' ? (
                        paper ? (
                          <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded ${paper.status === 'published' ? 'bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]' : 'bg-[#FAF8F2] text-[#737B75] border border-[#E7E9E3]'}`}>
                            {paper.status === 'published' ? 'Paper Published' : 'Draft Paper'}
                          </span>
                        ) : (
                          <span className="text-xs text-[#B42318]">No paper yet</span>
                        )
                      ) : (
                        <span className="text-xs text-[#737B75]">Oral — no paper needed</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {exam.type === 'written' && (
                      <Link href={`/admin/exam-builder?examId=${exam.id}`}>
                        <Button size="sm" variant="outline">
                          <PenSquare className="w-3.5 h-3.5" />
                          {paper ? 'Edit Questions' : 'Build Questions'}
                        </Button>
                      </Link>
                    )}
                    {paper && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => setResultsForPaperId(paper.id)}>
                          View Results
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEligibilityForPaperId(paper.id)}>
                          Eligibility
                        </Button>
                      </>
                    )}
                    {statusActions(exam, paper)}
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingExam(exam);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </Button>
                  </div>

                  {exam.type === 'written' && exam.availabilityStatus === 'upcoming' && (!paper || paper.status !== 'published') && (
                    <p className="text-xs text-[#B4690E] bg-[#FDF8F0] border border-[#ECD5B4] rounded-lg px-3 py-2">
                      Build and publish a question paper before opening this examination to students.
                    </p>
                  )}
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
        onCreated={(exam) => void handleCreated(exam)}
      />

      <Modal
        open={deletingExam !== null}
        onClose={() => {
          if (!deleting) setDeletingExam(null);
        }}
        title="Delete Examination?"
        description={deletingExam?.title}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDeletingExam(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              disabled={deleting}
              onClick={() => void handleDeleteExam()}
            >
              Delete Examination
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#B42318]">
          This permanently deletes the examination, its paper and questions, eligibility, submissions,
          exam sessions, and answers. This action cannot be undone.
        </p>
        {deleteError && (
          <p role="alert" className="mt-3 text-sm text-[#B42318]">
            {deleteError}
          </p>
        )}
      </Modal>

      {resultsForPaperId && (
        <ResultsPanel paperId={resultsForPaperId} onClose={() => setResultsForPaperId(null)} />
      )}
      {eligibilityForPaperId && (
        <EligibilityPanel paperId={eligibilityForPaperId} onClose={() => setEligibilityForPaperId(null)} />
      )}
    </div>
  );
}
