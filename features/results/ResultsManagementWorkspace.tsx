'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { computeResultTotals } from '@/services/api/workspaceService';
import { downloadLinesAsPdf } from '@/lib/pdfExport';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherStudents } from '@/hooks/teacher/useTeacherStudents';
import { useTeacherResults } from '@/hooks/teacher/useTeacherResults';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { num, type ApiStudentResultRow } from '@/types/api';
import { ResultPublishStatus, ResultType, StudentResultRecord } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const RESULT_TYPE_LABELS: Record<ResultType, string> = {
  weekly_result: 'Weekly Result',
  assessment_result: 'Assessment Result',
  final_result: 'Final Result',
};

// ── Real-mode inner component ────────────────────────────────────────────────
function RealResultsWorkspace({ scope }: { scope: 'teacher' | 'admin' }) {
  const queryClient = useQueryClient();
  const { activeTeacher } = useSabeel();
  const batchesQuery = useTeacherBatches();

  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formStudentId, setFormStudentId] = useState('');
  const [formCourseId, setFormCourseId] = useState('');
  const [formMutoonTitle, setFormMutoonTitle] = useState('');
  const [formResultType, setFormResultType] = useState<'final_result' | 'assessment_result' | 'weekly_result'>('final_result');
  const [formThathbeet, setFormThathbeet] = useState('0');
  const [formNewMem, setFormNewMem] = useState('0');
  const [formRecital, setFormRecital] = useState('0');
  const [formRecitalSessions, setFormRecitalSessions] = useState('0');
  const [formWeekly, setFormWeekly] = useState('');
  const [formWritten, setFormWritten] = useState('');
  const [formOral, setFormOral] = useState('');
  const [formRemarks, setFormRemarks] = useState('');

  const apiBatches = batchesQuery.data ?? [];

  useEffect(() => {
    if (apiBatches.length > 0 && !selectedBatchId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedBatchId(apiBatches[0].id);
    }
  }, [apiBatches, selectedBatchId]);

  const resultsQuery = useTeacherResults(selectedBatchId || undefined, undefined);
  const studentsQuery = useTeacherStudents(selectedBatchId || undefined);

  const rows = resultsQuery.data ?? [];
  const apiStudents = studentsQuery.data ?? [];
  const selectedBatch = apiBatches.find((b) => b.id === selectedBatchId);
  const sc = selectedBatch?.scoringConfig;
  const draftCount = rows.filter((r) => r.status === 'draft').length;

  const filteredResults = useMemo(() => {
    if (courseFilter === 'all') return rows;
    return rows.filter((r) => r.courseId === courseFilter);
  }, [rows, courseFilter]);

  const livePreview = useMemo(() => {
    if (!sc) return { totalMarks: 0, maxTotalMarks: 0, combinedExamScore: null, maxCombinedExamScore: 0, examPercentage: 0, examPassStatus: 'not_applicable' as const };
    return computeResultTotals({
      config: {
        batchId: selectedBatchId,
        useThathbeet: sc.useThathbeet,
        maxThathbeet: num(sc.maxThathbeet),
        useNewMemorization: sc.useNewMemorization,
        maxNewMemorization: num(sc.maxNewMemorization),
        useLiveRecital: sc.useLiveRecital,
        maxLiveRecital: num(sc.maxLiveRecital),
        maxRecitalSessions: sc.maxRecitalSessions,
        useWeeklyThathbeet: sc.useWeeklyThathbeet,
        maxWeeklyThathbeet: num(sc.maxWeeklyThathbeet),
        useWrittenExam: sc.useWrittenExam,
        maxWrittenExam: num(sc.maxWrittenExam),
        useOralExam: sc.useOralExam,
        maxOralExam: num(sc.maxOralExam),
        examPassPercentage: sc.examPassPercentage,
      },
      thathbeetMarks: Number(formThathbeet) || 0,
      newMemorizationMarks: Number(formNewMem) || 0,
      liveRecitalMarks: Number(formRecital) || 0,
      weeklyThathbeetMarks: sc.useWeeklyThathbeet ? Number(formWeekly) || 0 : null,
      writtenExamMarks: formWritten === '' ? null : Number(formWritten),
      oralExamMarks: formOral === '' ? null : Number(formOral),
    });
  }, [sc, selectedBatchId, formThathbeet, formNewMem, formRecital, formWeekly, formWritten, formOral]);

  const openAddModal = () => {
    setEditingId(undefined);
    setFormStudentId(apiStudents[0]?.id ?? '');
    setFormCourseId('');
    setFormMutoonTitle('');
    setFormResultType('final_result');
    setFormThathbeet('0'); setFormNewMem('0'); setFormRecital('0');
    setFormRecitalSessions(String(sc?.maxRecitalSessions ?? 8));
    setFormWeekly(sc?.useWeeklyThathbeet ? '0' : '');
    setFormWritten(''); setFormOral(''); setFormRemarks('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (row: ApiStudentResultRow) => {
    setEditingId(row.id);
    setFormStudentId(row.studentId);
    setFormCourseId(row.courseId);
    setFormMutoonTitle(row.mutoonTitle);
    setFormResultType(row.resultType as 'final_result' | 'assessment_result' | 'weekly_result');
    setFormThathbeet(String(num(row.thathbeetMarks)));
    setFormNewMem(String(num(row.newMemorizationMarks)));
    setFormRecital(String(num(row.liveRecitalMarks)));
    setFormRecitalSessions(String(row.liveRecitalSessionsAttended ?? 0));
    setFormWeekly(row.weeklyThathbeetMarks !== null ? String(num(row.weeklyThathbeetMarks)) : '');
    setFormWritten(row.writtenExamMarks !== null ? String(num(row.writtenExamMarks)) : '');
    setFormOral(row.oralExamMarks !== null ? String(num(row.oralExamMarks)) : '');
    setFormRemarks(row.teacherRemarks ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (publishStatus: 'draft' | 'published') => {
    if (!formStudentId || !selectedBatchId) { setFormError('Please select a student.'); return; }
    setSubmitting(true); setFormError(null);
    try {
      await apiFetch('/api/teacher/results', {
        method: 'POST',
        body: {
          studentId: formStudentId,
          batchId: selectedBatchId,
          courseId: formCourseId || selectedBatchId,
          mutoonTitle: formMutoonTitle.trim() || 'Assigned Mutoon',
          resultType: formResultType,
          status: publishStatus,
          thathbeetMarks: sc?.useThathbeet ? Number(formThathbeet) || 0 : null,
          newMemorizationMarks: sc?.useNewMemorization ? Number(formNewMem) || 0 : null,
          liveRecitalMarks: sc?.useLiveRecital ? Number(formRecital) || 0 : null,
          liveRecitalSessionsAttended: Number(formRecitalSessions) || 0,
          weeklyThathbeetMarks: sc?.useWeeklyThathbeet ? Number(formWeekly) || 0 : null,
          writtenExamMarks: formWritten.trim() === '' ? null : Number(formWritten),
          oralExamMarks: formOral.trim() === '' ? null : Number(formOral),
          totalMarks: livePreview.totalMarks,
          maxTotalMarks: livePreview.maxTotalMarks,
          maxCombinedExamScore: livePreview.maxCombinedExamScore,
          teacherRemarks: formRemarks.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      const st = apiStudents.find((s) => s.id === formStudentId);
      setNotice(`${publishStatus === 'published' ? 'Published' : 'Saved draft'} result for ${st?.fullName ?? 'student'}.`);
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save result.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishDrafts = async () => {
    if (!selectedBatchId) return;
    setSubmitting(true);
    try {
      await apiFetch('/api/teacher/results/publish', {
        method: 'POST',
        body: { batchId: selectedBatchId },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setNotice(`Published draft results for ${selectedBatch?.code ?? 'batch'}.`);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Failed to publish drafts.');
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQuery.isLoading) return <QuerySkeleton text="Loading results…" />;
  if (batchesQuery.error) return <QueryError error={batchesQuery.error} onRetry={() => { void batchesQuery.refetch(); }} />;

  const columns: DataColumn<ApiStudentResultRow>[] = [
    {
      key: 'student',
      header: 'Student & Mutoon',
      render: (row) => {
        const st = apiStudents.find((s) => s.id === row.studentId);
        return (<div><p className="font-medium text-[#202923]">{st?.fullName ?? row.studentId}</p><p className="text-xs text-[#737B75]">{row.mutoonTitle} · {row.resultType}</p></div>);
      },
    },
    {
      key: 'coursework',
      header: 'Coursework Marks',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>Thathbeet: {num(row.thathbeetMarks) || '—'} · New Mem: {num(row.newMemorizationMarks) || '—'}</p>
          <p>Recital: {num(row.liveRecitalMarks) || '—'}{row.weeklyThathbeetMarks !== null ? ` · Weekly: ${num(row.weeklyThathbeetMarks)}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'exam',
      header: 'Combined Exam',
      render: (row) => (
        <div className="text-xs font-mono-tabular">
          {row.combinedExamScore !== null ? (
            <><p className="font-semibold text-[#173D35]">{num(row.combinedExamScore)}/{num(row.maxCombinedExamScore)} ({row.examPercentage}%)</p><p className="text-[#737B75]">W: {num(row.writtenExamMarks)} · O: {num(row.oralExamMarks)}</p></>
          ) : (
            <span className="text-[#737B75]">Pending</span>
          )}
        </div>
      ),
    },
    { key: 'exam_status', header: 'Exam Status', render: (row) => <StatusBadge status={row.examPassStatus} /> },
    { key: 'total', header: 'Total', align: 'right', render: (row) => <span className="font-mono-tabular font-semibold text-[#202923]">{num(row.totalMarks)}/{num(row.maxTotalMarks)}</span> },
    { key: 'status', header: 'Visibility', render: (row) => <StatusBadge status={row.status} /> },
    { key: 'actions', header: 'Actions', align: 'right', render: (row) => (<Button variant="outline" size="sm" onClick={() => openEditModal(row)}><Edit3 className="w-3.5 h-3.5" /><span>{row.status === 'published' ? 'Correct' : 'Edit'}</span></Button>) },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">{scope === 'admin' ? 'Program-Wide Marksheets' : 'Assigned Cohort Marksheets'} · Staff Only</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Results &amp; Marksheet Management</h1>
          <p className="text-sm text-[#525D56]">Enter marks, save drafts, verify the {sc?.examPassPercentage ?? 70}% combined exam threshold, then publish to students.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {draftCount > 0 && (<Button variant="secondary" size="sm" loading={submitting} disabled={submitting} onClick={() => { void handlePublishDrafts(); }}><Send className="w-3.5 h-3.5" /><span>Publish Drafts ({draftCount})</span></Button>)}
          <Button size="sm" onClick={openAddModal}><Plus className="w-3.5 h-3.5" /><span>Add Result Entry</span></Button>
        </div>
      </header>

      {notice && (<div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3"><CheckCircle2 className="w-4 h-4 shrink-0" /><span>{notice}</span></div>)}

      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select value={selectedBatchId} onChange={(e) => { setSelectedBatchId(e.target.value); setCourseFilter('all'); }} aria-label="Select batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]">
              {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.name}</option>))}
            </select>
          </div>
          {sc && (
            <div className="flex items-center gap-2 text-xs text-[#525D56]">
              <ShieldCheck className="w-4 h-4 text-[#173D35] shrink-0" />
              <span>Exam Pass Rule: <strong className="text-[#173D35]">{sc.examPassPercentage}% of Written ({num(sc.maxWrittenExam)}) + Oral ({num(sc.maxOralExam)})</strong> · Weekly Thathbeet: {sc.useWeeklyThathbeet ? `Enabled (${num(sc.maxWeeklyThathbeet)} pts)` : 'Disabled'}</span>
            </div>
          )}
        </div>
      </Card>

      {resultsQuery.isLoading ? <QuerySkeleton text="Loading results…" /> : (
        <DataTable data={filteredResults} columns={columns} rowKey={(row) => row.id} searchPlaceholder="Search student or Mutoon..." searchableText={(row) => { const st = apiStudents.find((s) => s.id === row.studentId); return `${st?.fullName ?? ''} ${row.mutoonTitle}`; }} emptyTitle="No result records for this batch" emptyDescription="Use Add Result Entry above to record marks and save drafts or publish to students." />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit / Correct Result Entry' : 'Add Student Result Entry'} description={`${selectedBatch?.code ?? ''} · Staff marksheet entry`}>
        <div className="space-y-4">
          {formError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{formError}</span></div>)}
          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Student &amp; Result</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Student" htmlFor="rres-student" required>
                <Select id="rres-student" value={formStudentId} onChange={(e) => setFormStudentId(e.target.value)}>
                  {apiStudents.map((s) => (<option key={s.id} value={s.id}>{s.fullName}</option>))}
                </Select>
              </FieldWrapper>
              <FieldWrapper label="Result Type" htmlFor="rres-type" required>
                <Select id="rres-type" value={formResultType} onChange={(e) => setFormResultType(e.target.value as 'final_result' | 'assessment_result' | 'weekly_result')}>
                  <option value="final_result">Final Result</option>
                  <option value="assessment_result">Assessment Result</option>
                  <option value="weekly_result">Weekly Result Summary</option>
                </Select>
              </FieldWrapper>
            </div>
            <FieldWrapper label="Mutoon Title" htmlFor="rres-mutoon">
              <Input id="rres-mutoon" value={formMutoonTitle} onChange={(e) => setFormMutoonTitle(e.target.value)} placeholder="e.g., Al-Arba'een An-Nawawiyyah" />
            </FieldWrapper>
          </section>
          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Coursework &amp; Recital Marks</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {sc?.useThathbeet && (<FieldWrapper label={`Thathbeet / ${num(sc.maxThathbeet)}`} htmlFor="rres-th"><Input id="rres-th" type="number" step="0.5" value={formThathbeet} onChange={(e) => setFormThathbeet(e.target.value)} /></FieldWrapper>)}
              {sc?.useNewMemorization && (<FieldWrapper label={`New Mem / ${num(sc.maxNewMemorization)}`} htmlFor="rres-new"><Input id="rres-new" type="number" step="0.5" value={formNewMem} onChange={(e) => setFormNewMem(e.target.value)} /></FieldWrapper>)}
              {sc?.useLiveRecital && (<FieldWrapper label={`Recital / ${num(sc.maxLiveRecital)}`} htmlFor="rres-rec"><Input id="rres-rec" type="number" step="0.5" value={formRecital} onChange={(e) => setFormRecital(e.target.value)} /></FieldWrapper>)}
              <FieldWrapper label={`Sessions / ${sc?.maxRecitalSessions ?? 8}`} htmlFor="rres-sess"><Input id="rres-sess" type="number" value={formRecitalSessions} onChange={(e) => setFormRecitalSessions(e.target.value)} /></FieldWrapper>
              {sc?.useWeeklyThathbeet && (<FieldWrapper label={`Weekly / ${num(sc.maxWeeklyThathbeet)}`} htmlFor="rres-wk"><Input id="rres-wk" type="number" step="0.5" value={formWeekly} onChange={(e) => setFormWeekly(e.target.value)} /></FieldWrapper>)}
              {sc?.useWrittenExam && (<FieldWrapper label={`Written / ${num(sc.maxWrittenExam)}`} htmlFor="rres-wr"><Input id="rres-wr" type="number" step="0.5" value={formWritten} onChange={(e) => setFormWritten(e.target.value)} /></FieldWrapper>)}
              {sc?.useOralExam && (<FieldWrapper label={`Oral / ${num(sc.maxOralExam)}`} htmlFor="rres-or"><Input id="rres-or" type="number" step="0.5" value={formOral} onChange={(e) => setFormOral(e.target.value)} /></FieldWrapper>)}
            </div>
          </section>
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Summary &amp; Remarks</h3>
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div><span className="text-[#737B75]">Marksheet Total: </span><strong className="font-mono-tabular text-[#202923]">{livePreview.totalMarks} / {livePreview.maxTotalMarks}</strong></div>
              <div className="flex items-center gap-2"><span className="text-[#737B75]">Combined Exam: <strong className="font-mono-tabular text-[#173D35]">{livePreview.combinedExamScore ?? '—'}/{livePreview.maxCombinedExamScore} ({livePreview.examPercentage ?? 0}%)</strong></span><StatusBadge status={livePreview.examPassStatus} /></div>
            </div>
            <FieldWrapper label="Teacher Remarks / Feedback" htmlFor="rres-remarks">
              <Textarea id="rres-remarks" rows={2} value={formRemarks} onChange={(e) => setFormRemarks(e.target.value)} placeholder="Optional remarks shared privately with the student..." />
            </FieldWrapper>
          </section>
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="secondary" size="sm" loading={submitting} disabled={submitting} onClick={() => { void handleSave('draft'); }}>{submitting ? 'Saving…' : 'Save as Draft'}</Button>
            <Button size="sm" loading={submitting} disabled={submitting} onClick={() => { void handleSave('published'); }}>{submitting ? 'Publishing…' : 'Publish to Student'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function ResultsManagementWorkspace({ scope }: { scope: 'teacher' | 'admin' }) {
  if (!isMock && scope === 'teacher') return <RealResultsWorkspace scope={scope} />;
  return <MockResultsWorkspace scope={scope} />;
}
// ── Mock-mode workspace ───────────────────────────────────────────────────────
function MockResultsWorkspace({ scope }: { scope: 'teacher' | 'admin' }) {
  const {
    activeTeacher,
    batches,
    courses,
    students,
    scoringConfigs,
    studentResults,
    upsertStudentResultMock,
    publishBatchResultsMock,
  } = useSabeel();

  const visibleBatches = useMemo(() => {
    if (scope === 'admin') return batches;
    return batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id));
  }, [batches, scope, activeTeacher.assignedBatchIds]);

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    visibleBatches.find((b) => b.id === 'batch-03')?.id ?? visibleBatches[0]?.id ?? 'batch-03'
  );
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [formStudentId, setFormStudentId] = useState<string>('');
  const [formCourseId, setFormCourseId] = useState<string>('');
  const [formResultType, setFormResultType] = useState<ResultType>('final_result');
  const [formThathbeet, setFormThathbeet] = useState('18');
  const [formNewMem, setFormNewMem] = useState('18');
  const [formRecital, setFormRecital] = useState('17.5');
  const [formRecitalSessions, setFormRecitalSessions] = useState('7');
  const [formWeekly, setFormWeekly] = useState('9');
  const [formWritten, setFormWritten] = useState('17');
  const [formOral, setFormOral] = useState('8');
  const [formRemarks, setFormRemarks] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedBatch =
    visibleBatches.find((b) => b.id === selectedBatchId) ?? visibleBatches[0];
  const batchCourses = useMemo(
    () => courses.filter((c) => c.batchId === selectedBatch?.id),
    [courses, selectedBatch?.id]
  );
  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === selectedBatch?.id),
    [students, selectedBatch?.id]
  );
  const activeConfig = useMemo(
    () =>
      scoringConfigs.find((c) => c.batchId === selectedBatch?.id) ?? {
        batchId: selectedBatch?.id ?? 'batch-03',
        useThathbeet: true,
        maxThathbeet: 20,
        useNewMemorization: true,
        maxNewMemorization: 20,
        useLiveRecital: true,
        maxLiveRecital: 20,
        maxRecitalSessions: 8,
        useWeeklyThathbeet: Boolean(selectedBatch?.weeklyThathbeetEnabled),
        maxWeeklyThathbeet: 10,
        useWrittenExam: true,
        maxWrittenExam: 20,
        useOralExam: true,
        maxOralExam: 10,
        examPassPercentage: 70,
      },
    [scoringConfigs, selectedBatch]
  );

  const filteredResults = useMemo(() => {
    return studentResults.filter((r) => {
      if (r.batchId !== selectedBatch?.id) return false;
      if (courseFilter !== 'all' && r.courseId !== courseFilter) return false;
      return true;
    });
  }, [studentResults, selectedBatch?.id, courseFilter]);

  const draftCount = filteredResults.filter((r) => r.status === 'draft').length;

  const livePreview = useMemo(() => {
    return computeResultTotals({
      config: activeConfig,
      thathbeetMarks: Number(formThathbeet) || 0,
      newMemorizationMarks: Number(formNewMem) || 0,
      liveRecitalMarks: Number(formRecital) || 0,
      weeklyThathbeetMarks: activeConfig.useWeeklyThathbeet ? Number(formWeekly) || 0 : null,
      writtenExamMarks: formWritten === '' ? null : Number(formWritten),
      oralExamMarks: formOral === '' ? null : Number(formOral),
    });
  }, [
    activeConfig,
    formThathbeet,
    formNewMem,
    formRecital,
    formWeekly,
    formWritten,
    formOral,
  ]);

  const openAddModal = () => {
    setEditingId(undefined);
    setFormStudentId(batchStudents[0]?.id ?? students[0]?.id ?? '');
    setFormCourseId(batchCourses[0]?.id ?? courses[0]?.id ?? '');
    setFormResultType('final_result');
    setFormThathbeet('18');
    setFormNewMem('18');
    setFormRecital('17.5');
    setFormRecitalSessions(String(activeConfig.maxRecitalSessions));
    setFormWeekly(activeConfig.useWeeklyThathbeet ? '9' : '');
    setFormWritten('16');
    setFormOral('8');
    setFormRemarks('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: StudentResultRecord) => {
    setEditingId(rec.id);
    setFormStudentId(rec.studentId);
    setFormCourseId(rec.courseId);
    setFormResultType(rec.resultType);
    setFormThathbeet(String(rec.thathbeetMarks ?? 0));
    setFormNewMem(String(rec.newMemorizationMarks ?? 0));
    setFormRecital(String(rec.liveRecitalMarks ?? 0));
    setFormRecitalSessions(String(rec.liveRecitalSessionsAttended ?? 0));
    setFormWeekly(rec.weeklyThathbeetMarks !== null ? String(rec.weeklyThathbeetMarks) : '');
    setFormWritten(rec.writtenExamMarks !== null ? String(rec.writtenExamMarks) : '');
    setFormOral(rec.oralExamMarks !== null ? String(rec.oralExamMarks) : '');
    setFormRemarks(rec.teacherRemarks ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (publishStatus: ResultPublishStatus) => {
    if (!formStudentId || !formCourseId || !selectedBatch) {
      setFormError('Please select both a student and a Mutoon/course.');
      return;
    }

    const course = courses.find((c) => c.id === formCourseId);
    upsertStudentResultMock({
      id: editingId,
      studentId: formStudentId,
      batchId: selectedBatch.id,
      courseId: formCourseId,
      mutoonTitle: course?.title ?? 'Assigned Mutoon',
      resultType: formResultType,
      status: publishStatus,
      thathbeetMarks: activeConfig.useThathbeet ? Number(formThathbeet) || 0 : null,
      newMemorizationMarks: activeConfig.useNewMemorization ? Number(formNewMem) || 0 : null,
      liveRecitalMarks: activeConfig.useLiveRecital ? Number(formRecital) || 0 : null,
      liveRecitalSessionsAttended: Number(formRecitalSessions) || 0,
      weeklyThathbeetMarks: activeConfig.useWeeklyThathbeet
        ? Number(formWeekly) || 0
        : null,
      writtenExamMarks: formWritten.trim() === '' ? null : Number(formWritten),
      oralExamMarks: formOral.trim() === '' ? null : Number(formOral),
      teacherRemarks: formRemarks.trim() || undefined,
      authorName: scope === 'admin' ? 'Sabeelun Najaah Administration' : activeTeacher.fullName,
    });

    const st = students.find((s) => s.id === formStudentId);
    setNotice(
      `${publishStatus === 'published' ? 'Published' : 'Saved draft'} result for ${st?.fullName ?? 'student'}.`
    );
    setModalOpen(false);
  };

  const handlePublishDrafts = () => {
    if (!selectedBatch) return;
    const publishedCount = publishBatchResultsMock(
      selectedBatch.id,
      courseFilter === 'all' ? undefined : courseFilter
    );
    setNotice(
      publishedCount > 0
        ? `Published ${publishedCount} draft result(s) for ${selectedBatch.code}. Students can now view only their own records in My Results.`
        : 'No draft results pending publication for this selection.'
    );
  };

  const handleExportPdf = () => {
    if (!selectedBatch) return;
    const lines = filteredResults.map((r) => {
      const st = students.find((s) => s.id === r.studentId);
      const name = (st?.fullName ?? 'Student').padEnd(22).slice(0, 22);
      const total = `${r.totalMarks}/${r.maxTotalMarks}`.padEnd(11);
      const exam =
        r.combinedExamScore !== null
          ? `${r.writtenExamMarks}+${r.oralExamMarks}=${r.combinedExamScore}/${r.maxCombinedExamScore} (${r.examPercentage}%)`
          : 'Pending';
      return `${name} | Total: ${total} | Exam: ${exam.padEnd(22)} | ${r.examPassStatus.toUpperCase()} | ${r.status.toUpperCase()}`;
    });

    downloadLinesAsPdf({
      filename: `${selectedBatch.code}-Official-Result-Sheet.pdf`,
      title: `Sabeelun Najaah — Batch Result Sheet (${selectedBatch.code})`,
      subtitle: `${selectedBatch.name} | Exam Pass Rule: ${activeConfig.examPassPercentage}% Combined (Written ${activeConfig.maxWrittenExam} + Oral ${activeConfig.maxOralExam})`,
      lines: lines.length > 0 ? lines : ['No result records available for this batch filter.'],
    });
    setNotice(`Downloaded ${selectedBatch.code} official batch result sheet PDF.`);
  };

  const columns: DataColumn<StudentResultRecord>[] = [
    {
      key: 'student',
      header: 'Student & Mutoon',
      render: (row) => {
        const st = students.find((s) => s.id === row.studentId);
        return (
          <div>
            <p className="font-medium text-[#202923]">{st?.fullName ?? 'Student'}</p>
            <p className="text-xs text-[#737B75]">
              {row.mutoonTitle} · {RESULT_TYPE_LABELS[row.resultType]}
            </p>
          </div>
        );
      },
    },
    {
      key: 'coursework',
      header: 'Coursework Marks',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>
            Thathbeet: {row.thathbeetMarks ?? '—'} · New Mem: {row.newMemorizationMarks ?? '—'}
          </p>
          <p>
            Recital: {row.liveRecitalMarks ?? '—'}
            {row.weeklyThathbeetMarks !== null ? ` · Weekly: ${row.weeklyThathbeetMarks}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'exam',
      header: 'Combined Exam',
      render: (row) => (
        <div className="text-xs font-mono-tabular">
          {row.combinedExamScore !== null ? (
            <>
              <p className="font-semibold text-[#173D35]">
                {row.combinedExamScore}/{row.maxCombinedExamScore} ({row.examPercentage}%)
              </p>
              <p className="text-[#737B75]">
                W: {row.writtenExamMarks} · O: {row.oralExamMarks}
              </p>
            </>
          ) : (
            <span className="text-[#737B75]">Pending</span>
          )}
        </div>
      ),
    },
    {
      key: 'exam_status',
      header: 'Exam Status',
      render: (row) => <StatusBadge status={row.examPassStatus} />,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular font-semibold text-[#202923]">
          {row.totalMarks}/{row.maxTotalMarks}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Visibility',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openEditModal(row)}>
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{row.status === 'published' ? 'Correct' : 'Edit'}</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            {scope === 'admin' ? 'Program-Wide Marksheets' : 'Assigned Cohort Marksheets'} · Staff
            Only
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Results &amp; Marksheet Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Enter marks, save drafts, verify the {activeConfig.examPassPercentage}% combined oral
            and written exam threshold, publish privately to students, or export batch PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" size="sm" onClick={handleExportPdf}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Batch PDF</span>
          </Button>
          {draftCount > 0 && (
            <Button variant="secondary" size="sm" onClick={handlePublishDrafts}>
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publish Drafts ({draftCount})</span>
            </Button>
          )}
          <Button size="sm" onClick={openAddModal}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Result Entry</span>
          </Button>
        </div>
      </header>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Batch & Course Selector + Scoring Policy Strip */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedBatch?.id ?? ''}
              onChange={(e) => {
                setSelectedBatchId(e.target.value);
                setCourseFilter('all');
              }}
              aria-label="Select batch"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
            >
              {visibleBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>

            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Select Mutoon or course"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
            >
              <option value="all">All Batch Courses</option>
              {batchCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#525D56]">
            <ShieldCheck className="w-4 h-4 text-[#173D35] shrink-0" aria-hidden="true" />
            <span>
              Exam Pass Rule:{' '}
              <strong className="text-[#173D35]">
                {activeConfig.examPassPercentage}% of Written ({activeConfig.maxWrittenExam}) + Oral (
                {activeConfig.maxOralExam})
              </strong>{' '}
              · Live Recital Cap: {activeConfig.maxRecitalSessions} sessions · Weekly Thathbeet:{' '}
              {activeConfig.useWeeklyThathbeet ? `Enabled (${activeConfig.maxWeeklyThathbeet} pts)` : 'Disabled'}
            </span>
          </div>
        </div>
      </Card>

      <DataTable
        data={filteredResults}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search student or Mutoon..."
        searchableText={(row) => {
          const st = students.find((s) => s.id === row.studentId);
          return `${st?.fullName ?? ''} ${row.mutoonTitle} ${row.resultType}`;
        }}
        emptyTitle="No result records for this batch and course"
        emptyDescription="Use Add Result Entry above to record marks and save drafts or publish to students."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit / Correct Result Entry' : 'Add Student Result Entry'}
        description={`${selectedBatch?.code ?? ''} · Staff marksheet entry (published privately per student)`}
      >
        <div className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Student &amp; Result</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Student" htmlFor="res-student" required>
              <Select
                id="res-student"
                value={formStudentId}
                onChange={(e) => setFormStudentId(e.target.value)}
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Result Type" htmlFor="res-type" required>
              <Select
                id="res-type"
                value={formResultType}
                onChange={(e) => setFormResultType(e.target.value as ResultType)}
              >
                <option value="final_result">Final Result</option>
                <option value="assessment_result">Assessment Result</option>
                <option value="weekly_result">Weekly Result Summary</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Course / Mutoon" htmlFor="res-course" required>
            <Select
              id="res-course"
              value={formCourseId}
              onChange={(e) => setFormCourseId(e.target.value)}
            >
              {(batchCourses.length > 0 ? batchCourses : courses).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </FieldWrapper>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Coursework &amp; Recital Marks</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {activeConfig.useThathbeet && (
              <FieldWrapper label={`Thathbeet / ${activeConfig.maxThathbeet}`} htmlFor="res-th">
                <Input
                  id="res-th"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxThathbeet}
                  value={formThathbeet}
                  onChange={(e) => setFormThathbeet(e.target.value)}
                />
              </FieldWrapper>
            )}

            {activeConfig.useNewMemorization && (
              <FieldWrapper
                label={`New Mem / ${activeConfig.maxNewMemorization}`}
                htmlFor="res-new"
              >
                <Input
                  id="res-new"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxNewMemorization}
                  value={formNewMem}
                  onChange={(e) => setFormNewMem(e.target.value)}
                />
              </FieldWrapper>
            )}

            {activeConfig.useLiveRecital && (
              <FieldWrapper
                label={`Recital / ${activeConfig.maxLiveRecital}`}
                htmlFor="res-rec"
              >
                <Input
                  id="res-rec"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxLiveRecital}
                  value={formRecital}
                  onChange={(e) => setFormRecital(e.target.value)}
                />
              </FieldWrapper>
            )}

            <FieldWrapper
              label={`Sessions / ${activeConfig.maxRecitalSessions}`}
              htmlFor="res-sess"
            >
              <Input
                id="res-sess"
                type="number"
                min={0}
                max={activeConfig.maxRecitalSessions}
                value={formRecitalSessions}
                onChange={(e) => setFormRecitalSessions(e.target.value)}
              />
            </FieldWrapper>

            {activeConfig.useWeeklyThathbeet && (
              <FieldWrapper
                label={`Weekly Thathbeet / ${activeConfig.maxWeeklyThathbeet}`}
                htmlFor="res-wk"
              >
                <Input
                  id="res-wk"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxWeeklyThathbeet}
                  value={formWeekly}
                  onChange={(e) => setFormWeekly(e.target.value)}
                />
              </FieldWrapper>
            )}

            {activeConfig.useWrittenExam && (
              <FieldWrapper
                label={`Written Exam / ${activeConfig.maxWrittenExam}`}
                htmlFor="res-wr"
              >
                <Input
                  id="res-wr"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxWrittenExam}
                  value={formWritten}
                  onChange={(e) => setFormWritten(e.target.value)}
                />
              </FieldWrapper>
            )}

            {activeConfig.useOralExam && (
              <FieldWrapper
                label={`Oral Exam / ${activeConfig.maxOralExam}`}
                htmlFor="res-or"
              >
                <Input
                  id="res-or"
                  type="number"
                  step="0.5"
                  min={0}
                  max={activeConfig.maxOralExam}
                  value={formOral}
                  onChange={(e) => setFormOral(e.target.value)}
                />
              </FieldWrapper>
            )}
          </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Summary &amp; Remarks</h3>
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-[#737B75]">Marksheet Total: </span>
              <strong className="font-mono-tabular text-[#202923]">
                {livePreview.totalMarks} / {livePreview.maxTotalMarks}
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#737B75]">
                Combined Exam:{' '}
                <strong className="font-mono-tabular text-[#173D35]">
                  {livePreview.combinedExamScore ?? '—'}/{livePreview.maxCombinedExamScore} (
                  {livePreview.examPercentage ?? 0}%)
                </strong>
              </span>
              <StatusBadge status={livePreview.examPassStatus} />
            </div>
          </div>

          <FieldWrapper label="Teacher Remarks / Feedback" htmlFor="res-remarks">
            <Textarea
              id="res-remarks"
              rows={2}
              value={formRemarks}
              onChange={(e) => setFormRemarks(e.target.value)}
              placeholder="Optional remarks shared privately with the student..."
            />
          </FieldWrapper>
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="secondary" size="sm" onClick={() => handleSave('draft')}>
              Save as Draft
            </Button>
            <Button size="sm" onClick={() => handleSave('published')}>
              Publish to Student
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
