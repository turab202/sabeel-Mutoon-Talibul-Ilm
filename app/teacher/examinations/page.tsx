'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Video,
} from 'lucide-react';
import { Examination, ExaminationType } from '@/types/domain';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiExaminationRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

type ApiExamWithSummary = ApiExaminationRow & { participationSummary?: Record<string, number> };

function RealExaminationsPage() {
  const { activeTeacher, batches, mutoon } = useSabeel();
  const { data: teacherStudents = [] } = useQuery({
    queryKey: ['teacher', 'students'],
    queryFn: () => apiFetch<{ id: string; fullName: string; batchId: string }[]>('/api/teacher/students'),
  });

  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );

  const examsQuery = useQuery({
    queryKey: ['teacher', 'examinations'],
    queryFn: () => apiFetch<ApiExamWithSummary[]>('/api/teacher/examinations'),
  });

  const [typeFilter, setTypeFilter] = useState<'all' | 'oral' | 'written'>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [gradingExam, setGradingExam] = useState<ApiExamWithSummary | null>(null);
  const [gradingStudentId, setGradingStudentId] = useState<string>('');
  const [scoreLabel, setScoreLabel] = useState('');
  const [teacherFeedback, setTeacherFeedback] = useState('');
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeSaving, setGradeSaving] = useState(false);

  const filteredExams = useMemo(() => {
    const rows = examsQuery.data ?? [];
    return rows.filter((exam) => {
      if (typeFilter !== 'all' && exam.type !== typeFilter) return false;
      if (batchFilter !== 'all' && exam.batchId !== batchFilter) return false;
      return true;
    });
  }, [examsQuery.data, typeFilter, batchFilter]);

  const studentsForGradingExam = useMemo(() => {
    if (!gradingExam) return [];
    return teacherStudents.filter((s) => s.batchId === gradingExam.batchId);
  }, [teacherStudents, gradingExam]);

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingExam) return;
    if (!gradingStudentId) { setGradeError('Please select the student being graded.'); return; }
    if (!scoreLabel.trim() || !teacherFeedback.trim()) {
      setGradeError('Please provide both a score/mark and teacher feedback.');
      return;
    }
    setGradeSaving(true);
    setGradeError(null);
    try {
      await apiFetch(`/api/teacher/examinations/${gradingExam.id}/grade`, {
        method: 'POST',
        body: { studentId: gradingStudentId, scoreLabel: scoreLabel.trim(), teacherFeedback: teacherFeedback.trim() },
      });
      setStatusNotice(`Recorded result (${scoreLabel.trim()}) for "${gradingExam.title}".`);
      setGradingExam(null);
      void examsQuery.refetch();
    } catch (err: unknown) {
      setGradeError(err instanceof Error ? err.message : 'Failed to save grade. Please try again.');
    } finally {
      setGradeSaving(false);
    }
  };

  if (examsQuery.isLoading) return <QuerySkeleton text="Loading examinations…" />;
  if (examsQuery.error) return <QueryError error={examsQuery.error} onRetry={() => { void examsQuery.refetch(); }} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Formal Assessments · Zoom Oral &amp; Examination Build Written Exams</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Oral &amp; Written Examination Management</h1>
          <p className="text-sm text-[#525D56]">Schedule Zoom oral evaluations and Examination Build written assessments, then publish final scores and teacher commentary.</p>
        </div>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>
          <strong className="text-[#173D35]">Assessment Rule:</strong> Only{' '}
          <strong className="text-[#202923]">1 Written Exam</strong> and{' '}
          <strong className="text-[#202923]">1 Oral Exam</strong> are scheduled when a Mutoon book is completed.
        </span>
      </div>

      {statusNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Assigned Batches</option>
            {assignedBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} · {b.level}</option>))}
          </select>
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {([{ id: 'all', label: 'All Types' }, { id: 'oral', label: 'Oral (Zoom)' }, { id: 'written', label: 'Written (Examination Build)' }] as const).map((tab) => (
              <button key={tab.id} type="button" onClick={() => setTypeFilter(tab.id)} className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${typeFilter === tab.id ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]' : 'text-[#525D56] hover:text-[#202923]'}`}>{tab.label}</button>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#737B75] font-mono-tabular">{filteredExams.length} examinations</p>
      </div>

      {filteredExams.length === 0 ? (
        <EmptyState title="No examinations match the selected filter" description="Adjust batch or exam type filters." />
      ) : (
        <div className="space-y-4">
          {filteredExams.map((exam) => {
            const batch = batches.find((b) => b.id === exam.batchId);
            const matn = mutoon.find((m) => m.id === exam.mutoonId);
            return (
              <Card key={exam.id}>
                <CardHeader
                  title={exam.title}
                  subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''} · ${exam.type === 'oral' ? 'Oral Assessment (Zoom)' : 'Written Assessment (Examination Build)'}`}
                  action={<StatusBadge status={exam.availabilityStatus} />}
                />
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
                    <div><p className="text-xs text-[#737B75]">Scheduled Date</p><p className="font-mono-tabular font-medium text-[#202923] mt-0.5">{exam.scheduledDate}</p></div>
                    <div><p className="text-xs text-[#737B75]">Window / Time Slot</p><p className="font-medium text-[#202923] mt-0.5">{exam.timeSlot} ({exam.timeZone})</p></div>
                    <div><p className="text-xs text-[#737B75]">Status</p><p className="font-medium text-[#173D35] mt-0.5">{exam.availabilityStatus}</p></div>
                  </div>

                  {exam.type === 'written' && exam.participationSummary && (
                    <p className="text-xs text-[#525D56] bg-[#F7F5ED] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">
                      <strong className="text-[#173D35]">Participation:</strong>{' '}
                      Graded: {exam.participationSummary.graded ?? 0} · In Progress: {exam.participationSummary.in_progress ?? 0} · Submitted: {exam.participationSummary.submitted ?? 0}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {exam.type === 'oral' && exam.zoomLink && (
                        <a href={exam.zoomLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors">
                          <Video className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                          <span>Open Oral Zoom Room</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <Button size="sm" variant={exam.availabilityStatus === 'completed' ? 'outline' : 'primary'} onClick={() => { setGradingExam(exam); setGradingStudentId(''); setScoreLabel(''); setTeacherFeedback(''); setGradeError(null); }}>
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{exam.availabilityStatus === 'completed' ? 'Update Score & Feedback' : 'Record Grade & Feedback'}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(gradingExam)} onClose={() => setGradingExam(null)} title="Record Examination Result" description={gradingExam?.title}>
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {gradeError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{gradeError}</span></div>)}
          <FieldWrapper label="Student" htmlFor="grade-student-r" required>
            <Select id="grade-student-r" value={gradingStudentId} onChange={(e) => setGradingStudentId(e.target.value)}>
              <option value="">Select student…</option>
              {studentsForGradingExam.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Score / Grade Label" htmlFor="grade-score-r" required>
            <Input id="grade-score-r" value={scoreLabel} onChange={(e) => setScoreLabel(e.target.value)} placeholder="e.g., 8 / 10 or 94 / 100" />
          </FieldWrapper>
          <FieldWrapper label="Teacher Evaluation Feedback" htmlFor="grade-feedback-r" required>
            <Textarea id="grade-feedback-r" rows={3} value={teacherFeedback} onChange={(e) => setTeacherFeedback(e.target.value)} placeholder="Summarize recitation accuracy, comprehension, and areas for improvement..." />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setGradingExam(null)} disabled={gradeSaving}>Cancel</Button>
            <Button type="submit" size="sm" disabled={gradeSaving}>{gradeSaving ? 'Saving…' : 'Save & Publish Result'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function TeacherExaminationsPage() {
  if (!isMock) return <RealExaminationsPage />;
  return <MockExaminationsPage />;
}
function MockExaminationsPage() {
  // ── Mock branch ──────────────────────────────────────────────────────────────
  const {
    activeTeacher,
    batches,
    mutoon,
    examinations,
    createExaminationMock,
    gradeExaminationMock,
  } = useSabeel();

  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );

  const [typeFilter, setTypeFilter] = useState<'all' | ExaminationType>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [newBatchId, setNewBatchId] = useState<string>(assignedBatches[0]?.id ?? 'batch-03');
  const [newMutoonId, setNewMutoonId] = useState<string>(assignedBatches[0]?.currentMutoonId ?? mutoon[0]?.id ?? 'matn-arbaeen-nawawiyyah');
  const [newType, setNewType] = useState<ExaminationType>('oral');
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-18');
  const [newTimeSlot, setNewTimeSlot] = useState('17:00 – 17:20 GMT');
  const [newZoomLink, setNewZoomLink] = useState('https://zoom.us/j/98123456100');
  const [createError, setCreateError] = useState<string | null>(null);
  const [gradingExam, setGradingExam] = useState<Examination | null>(null);
  const [scoreLabel, setScoreLabel] = useState('');
  const [teacherFeedback, setTeacherFeedback] = useState('');
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const filteredExams = useMemo(() => {
    return examinations.filter((exam) => {
      if (!activeTeacher.assignedBatchIds.includes(exam.batchId)) return false;
      if (typeFilter !== 'all' && exam.type !== typeFilter) return false;
      if (batchFilter !== 'all' && exam.batchId !== batchFilter) return false;
      return true;
    });
  }, [examinations, activeTeacher.assignedBatchIds, typeFilter, batchFilter]);

  const handleOpenGrade = (exam: Examination) => {
    setGradingExam(exam);
    setScoreLabel(exam.scoreLabel ?? '95 / 100');
    setTeacherFeedback(exam.teacherFeedback ?? '');
    setGradeError(null);
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate.trim() || !newTimeSlot.trim()) { setCreateError('Please enter an examination title, date, and time window.'); return; }
    if (newType === 'oral' && !newZoomLink.trim()) { setCreateError('Oral examinations require a Zoom meeting link.'); return; }
    const result = createExaminationMock({ batchId: newBatchId, mutoonId: newMutoonId, title: newTitle.trim(), type: newType, scheduledDate: newDate.trim(), timeSlot: newTimeSlot.trim(), zoomLink: newType === 'oral' ? newZoomLink.trim() : undefined });
    if (!result.ok) { setCreateError(result.error ?? 'Unable to schedule this examination.'); return; }
    setStatusNotice(`Scheduled end-of-book ${newType} examination "${newTitle.trim()}".`);
    setNewTitle(''); setCreateError(null); setCreateOpen(false);
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingExam) return;
    if (!scoreLabel.trim() || !teacherFeedback.trim()) { setGradeError('Please provide both a score/mark and teacher feedback.'); return; }
    gradeExaminationMock({ examId: gradingExam.id, scoreLabel: scoreLabel.trim(), teacherFeedback: teacherFeedback.trim() });
    setStatusNotice(`Recorded result (${scoreLabel.trim()}) for "${gradingExam.title}".`);
    setGradingExam(null); setGradeError(null);
  };

  const selectedFormBatch = assignedBatches.find((b) => b.id === newBatchId);
  const existingWritten = examinations.some((e) => e.batchId === newBatchId && e.mutoonId === newMutoonId && e.type === 'written');
  const existingOral = examinations.some((e) => e.batchId === newBatchId && e.mutoonId === newMutoonId && e.type === 'oral');
  const isSelectedMutoonCompleted = Boolean(selectedFormBatch?.completedMutoonIds.includes(newMutoonId));

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Formal Assessments · Zoom Oral &amp; Examination Build Written Exams</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Oral &amp; Written Examination Management</h1>
          <p className="text-sm text-[#525D56]">Schedule Zoom oral evaluations and Examination Build written assessments, then publish final scores and teacher commentary.</p>
        </div>
        <Button onClick={() => { setCreateError(null); setCreateOpen(true); }}><CalendarPlus className="w-4 h-4" /><span>Schedule Examination</span></Button>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span><strong className="text-[#173D35]">Assessment Rule:</strong> Only <strong className="text-[#202923]">1 Written Exam</strong> and <strong className="text-[#202923]">1 Oral Exam</strong> are scheduled when a Mutoon book is completed.</span>
        <span className="text-[#737B75]">Completed courses have no exams — full-book recordings are submitted via Weekly Thathbeet.</span>
      </div>

      {statusNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter examinations by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Assigned Batches</option>
            {assignedBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} · {b.level}</option>))}
          </select>
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {([{ id: 'all', label: 'All Types' }, { id: 'oral', label: 'Oral (Zoom)' }, { id: 'written', label: 'Written (Examination Build)' }] as const).map((tab) => (
              <button key={tab.id} type="button" onClick={() => setTypeFilter(tab.id)} className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${typeFilter === tab.id ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]' : 'text-[#525D56] hover:text-[#202923]'}`}>{tab.label}</button>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#737B75] font-mono-tabular">{filteredExams.length} examinations</p>
      </div>

      {filteredExams.length === 0 ? (
        <EmptyState title="No examinations match the selected filter" description="Adjust batch or exam type filters, or schedule a new assessment." />
      ) : (
        <div className="space-y-4">
          {filteredExams.map((exam) => {
            const batch = batches.find((b) => b.id === exam.batchId);
            const matn = mutoon.find((m) => m.id === exam.mutoonId);
            return (
              <Card key={exam.id}>
                <CardHeader title={exam.title} subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''} · ${exam.type === 'oral' ? 'Oral Assessment (Zoom)' : 'Written Assessment (Examination Build)'}`} action={<StatusBadge status={exam.availabilityStatus} />} />
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
                    <div><p className="text-xs text-[#737B75]">Scheduled Date</p><p className="font-mono-tabular font-medium text-[#202923] mt-0.5">{exam.scheduledDate}</p></div>
                    <div><p className="text-xs text-[#737B75]">Window / Time Slot</p><p className="font-medium text-[#202923] mt-0.5">{exam.timeSlot} ({exam.timeZone})</p></div>
                    <div><p className="text-xs text-[#737B75]">Result Status</p><p className="font-medium text-[#173D35] mt-0.5">{exam.scoreLabel ? `Graded: ${exam.scoreLabel}` : exam.submissionStatus === 'submitted' ? 'Student form submitted' : 'Awaiting completion'}</p></div>
                  </div>
                  {exam.type === 'written' && (<p className="text-xs text-[#525D56] bg-[#F7F5ED] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">{exam.scoreLabel ? `Awaiting results: ${exam.scoreLabel}` : 'Awaiting results'}</p>)}
                  {exam.teacherFeedback && (<div className="text-sm text-[#525D56] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-4 py-3"><span className="font-medium text-[#173D35]">Recorded Feedback: </span>{exam.teacherFeedback}</div>)}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {exam.type === 'oral' && exam.zoomLink && (
                        <a href={exam.zoomLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors">
                          <Video className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" /><span>Open Oral Zoom Room</span><ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <Button size="sm" variant={exam.availabilityStatus === 'completed' ? 'outline' : 'primary'} onClick={() => handleOpenGrade(exam)}>
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{exam.availabilityStatus === 'completed' ? 'Update Score & Feedback' : 'Record Grade & Feedback'}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Schedule Examination" description="Create an Oral (Zoom) or Examination Build written examination for an assigned batch.">
        <form onSubmit={handleCreateExam} className="space-y-4">
          {createError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{createError}</span></div>)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="exam-batch" required>
              <Select id="exam-batch" value={newBatchId} onChange={(e) => { const nextId = e.target.value; setNewBatchId(nextId); const b = assignedBatches.find((item) => item.id === nextId); if (b) setNewMutoonId(b.currentMutoonId); }}>
                {assignedBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.level}</option>))}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Assessment Format" htmlFor="exam-type" required>
              <Select id="exam-type" value={newType} onChange={(e) => setNewType(e.target.value as ExaminationType)}>
                <option value="oral">Oral Exam (Zoom)</option>
                <option value="written">Written Exam (Examination Build)</option>
              </Select>
            </FieldWrapper>
          </div>
          <FieldWrapper label="Mutoon Assessed (Active Book Only)" htmlFor="exam-mutoon" required>
            <Select id="exam-mutoon" value={newMutoonId} onChange={(e) => setNewMutoonId(e.target.value)}>
              {mutoon.map((m) => { const isDone = selectedFormBatch?.completedMutoonIds.includes(m.id); return (<option key={m.id} value={m.id} disabled={Boolean(isDone)}>{m.title} ({m.arabicTitle}){isDone ? ' — Completed (Weekly Thathbeet Only, No Exam)' : ''}</option>); })}
            </Select>
          </FieldWrapper>
          <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] px-3.5 py-2.5 text-xs text-[#525D56] space-y-1">
            {isSelectedMutoonCompleted ? (
              <p className="text-[#B42318] font-medium">This Mutoon book is already completed for {selectedFormBatch?.code}. Exams are not allowed on completed courses.</p>
            ) : (
              <p>Book Exam Quota ({selectedFormBatch?.code}): <strong className="text-[#202923]">Written {existingWritten ? '1/1 Scheduled' : '0/1 Available'}</strong> · <strong className="text-[#202923]">Oral {existingOral ? '1/1 Scheduled' : '0/1 Available'}</strong></p>
            )}
          </div>
          <FieldWrapper label="Examination Title" htmlFor="exam-title" required><Input id="exam-title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g., End-of-Section Oral Evaluation — Lines 1–30" /></FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Scheduled Date" htmlFor="exam-date" required><Input id="exam-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} /></FieldWrapper>
            <FieldWrapper label="Time Slot / Window" htmlFor="exam-slot" required><Input id="exam-slot" value={newTimeSlot} onChange={(e) => setNewTimeSlot(e.target.value)} placeholder="17:00 – 17:20 GMT" /></FieldWrapper>
          </div>
          {newType === 'oral' && (<FieldWrapper label="Zoom Meeting Link" htmlFor="exam-zoom" required><Input id="exam-zoom" type="url" value={newZoomLink} onChange={(e) => setNewZoomLink(e.target.value)} placeholder="https://zoom.us/j/..." /></FieldWrapper>)}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Publish Examination</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(gradingExam)} onClose={() => setGradingExam(null)} title="Record Examination Result" description={gradingExam?.title}>
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {gradeError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{gradeError}</span></div>)}
          <FieldWrapper label="Score / Grade Label" htmlFor="grade-score" required><Input id="grade-score" value={scoreLabel} onChange={(e) => setScoreLabel(e.target.value)} placeholder="e.g., 94 / 100 or Mumtaz (96%)" /></FieldWrapper>
          <FieldWrapper label="Teacher Evaluation Feedback" htmlFor="grade-feedback" required><Textarea id="grade-feedback" rows={3} value={teacherFeedback} onChange={(e) => setTeacherFeedback(e.target.value)} placeholder="Summarize recitation accuracy, textual comprehension, and areas for review..." /></FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setGradingExam(null)}>Cancel</Button>
            <Button type="submit" size="sm">Save &amp; Publish Result</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
