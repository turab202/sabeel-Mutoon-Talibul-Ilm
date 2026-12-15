'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { AssignmentCategory } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherAssignments } from '@/hooks/teacher/useTeacherAssignments';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiAssignment, ApiAssignmentCategory } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const CATEGORY_LABELS: Record<ApiAssignmentCategory, string> = {
  daily_thathbeet: 'Daily Thathbeet',
  new_memorization: 'New Memorization',
  weekly_thathbeet: 'Weekly Thathbeet',
};

function RealAssignmentsPage() {
  const queryClient = useQueryClient();
  const batchesQuery = useTeacherBatches();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ApiAssignmentCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formBatchId, setFormBatchId] = useState<string>('');
  const [formCategory, setFormCategory] = useState<ApiAssignmentCategory>('daily_thathbeet');
  const [formMutoonId, setFormMutoonId] = useState<string>('');
  const [formCourseId, setFormCourseId] = useState<string>('');
  const [formTitle, setFormTitle] = useState('');
  const [formPortion, setFormPortion] = useState('');
  const [formArabic, setFormArabic] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formWeekNumber, setFormWeekNumber] = useState('1');

  const assignmentsQuery = useTeacherAssignments(
    batchFilter !== 'all' || categoryFilter !== 'all'
      ? {
          batchId: batchFilter !== 'all' ? batchFilter : undefined,
          category: categoryFilter !== 'all' ? categoryFilter : undefined,
        }
      : undefined
  );

  const apiBatches = batchesQuery.data ?? [];
  const assignments = assignmentsQuery.data ?? [];

  const handleOpenCreate = () => {
    const batch = apiBatches[0];
    setFormBatchId(batch?.id ?? '');
    setFormMutoonId(batch?.currentMutoonId ?? '');
    setFormCourseId('');
    setFormCategory('daily_thathbeet');
    setFormTitle(''); setFormPortion(''); setFormArabic(''); setFormDueDate(''); setFormWeekNumber('1');
    setFormError(null);
    setModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formPortion.trim() || !formArabic.trim() || !formDueDate.trim()) {
      setFormError('Please fill in title, portion label, Arabic text excerpt, and due date.');
      return;
    }
    setSubmitting(true); setFormError(null);
    try {
      await apiFetch('/api/teacher/assignments', {
        method: 'POST',
        body: {
          batchId: formBatchId,
          mutoonId: formMutoonId || undefined,
          courseId: formCourseId || formBatchId,
          category: formCategory,
          title: formTitle.trim(),
          portionLabel: formPortion.trim(),
          arabicExcerpt: formArabic.trim(),
          dueDate: formDueDate.trim(),
          weekNumber: Number(formWeekNumber) || 1,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      const batch = apiBatches.find((b) => b.id === formBatchId);
      setCreatedNotice(`Assignment "${formTitle.trim()}" published to ${batch?.code ?? 'batch'}.`);
      setFormTitle(''); setFormPortion(''); setFormArabic('');
      setFormError(null); setModalOpen(false);
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.status === 403) {
        setFormError('Weekly Thathbeet is not active for this batch.');
      } else if (err instanceof ApiClientError && err.status === 409) {
        setFormError('A duplicate assignment already exists for this batch and date.');
      } else {
        setFormError(err instanceof Error ? err.message : 'Failed to create assignment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQuery.isLoading) return <QuerySkeleton text="Loading assignments…" />;
  if (batchesQuery.error) return <QueryError error={batchesQuery.error} onRetry={() => { void batchesQuery.refetch(); }} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Assignment Planning · {apiBatches.length} Assigned Batches</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Assignment Management</h1>
          <p className="text-sm text-[#525D56]">Create and manage Daily Thathbeet, New Memorization, and conditional Weekly Thathbeet assignments.</p>
        </div>
        <Button onClick={handleOpenCreate}><Plus className="w-4 h-4" /><span>Create Assignment</span></Button>
      </div>

      {createdNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{createdNotice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter assignments by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Assigned Batches</option>
            {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} · {b.level}</option>))}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | ApiAssignmentCategory)} aria-label="Filter by category" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Categories</option>
            <option value="daily_thathbeet">Daily Thathbeet</option>
            <option value="new_memorization">New Memorization</option>
            <option value="weekly_thathbeet">Weekly Thathbeet</option>
          </select>
        </div>
        <p className="text-xs text-[#737B75] font-mono-tabular">{assignmentsQuery.isLoading ? '…' : assignments.length} assignments</p>
      </div>

      {assignmentsQuery.isLoading ? (
        <QuerySkeleton text="Loading assignments…" />
      ) : assignments.length === 0 ? (
        <EmptyState title="No assignments match the active filter" description="Select another batch or category, or create a new assignment." action={<Button size="sm" onClick={handleOpenCreate}>Create Assignment</Button>} />
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment: ApiAssignment) => {
            const batch = apiBatches.find((b) => b.id === assignment.batchId);
            return (
              <Card key={assignment.id}>
                <CardHeader
                  title={assignment.title}
                  subtitle={`${batch?.code ?? ''} · ${CATEGORY_LABELS[assignment.category]} · Week ${assignment.weekNumber}`}
                  action={
                    <div className="text-right">
                      <p className="text-xs text-[#737B75]">Due Deadline</p>
                      <p className="text-xs font-mono-tabular font-medium text-[#202923]">{assignment.dueDate}</p>
                    </div>
                  }
                />
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">
                    <span>Assigned Portion: <strong className="text-[#202923] font-medium">{assignment.portionLabel}</strong></span>
                    {assignment.category === 'weekly_thathbeet' && (<span className="text-[#173D35] font-medium">Completed Matn Revision</span>)}
                  </div>
                  <ArabicTextBlock title="Assigned Matn Excerpt" text={assignment.arabicExcerpt} size="sm" />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Batch Assignment" description="Assign Daily Thathbeet, New Memorization, or eligible Weekly Thathbeet to one of your assigned cohorts.">
        <form onSubmit={(e) => { void handleCreateSubmit(e); }} className="space-y-4">
          {formError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span></div>)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Target Batch" htmlFor="assign-batch-r" required>
              <Select id="assign-batch-r" value={formBatchId} onChange={(e) => setFormBatchId(e.target.value)}>
                {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.level}</option>))}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Assignment Category" htmlFor="assign-category-r" required>
              <Select id="assign-category-r" value={formCategory} onChange={(e) => setFormCategory(e.target.value as ApiAssignmentCategory)}>
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet">Weekly Thathbeet</option>
              </Select>
            </FieldWrapper>
          </div>
          <FieldWrapper label="Assignment Title" htmlFor="assign-title-r" required>
            <Input id="assign-title-r" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g., New Memorization — Hadith 19 & 20" />
          </FieldWrapper>
          <FieldWrapper label="Portion Label" htmlFor="assign-portion-r" required>
            <Input id="assign-portion-r" value={formPortion} onChange={(e) => setFormPortion(e.target.value)} placeholder="e.g., Al-Arba'een: Hadith 19–20" />
          </FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Due Date & Time" htmlFor="assign-due-r" required>
              <Input id="assign-due-r" value={formDueDate} onChange={(e) => setFormDueDate(e.target.value)} placeholder="YYYY-MM-DD HH:mm" />
            </FieldWrapper>
            <FieldWrapper label="Week Number" htmlFor="assign-week-r" required>
              <Input id="assign-week-r" type="number" min={1} value={formWeekNumber} onChange={(e) => setFormWeekNumber(e.target.value)} />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Arabic Matn Excerpt" htmlFor="assign-arabic-r" hint="Displayed RTL with Tashkeel inside the student recording workspace." required>
            <Textarea id="assign-arabic-r" dir="rtl" lang="ar" rows={3} className="font-arabic text-base leading-relaxed" value={formArabic} onChange={(e) => setFormArabic(e.target.value)} placeholder="أدخل نص المتن المطلوب مع التشكيل..." />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={submitting}>{submitting ? 'Publishing…' : 'Publish Assignment'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function TeacherAssignmentsPage() {
  if (!isMock) return <RealAssignmentsPage />;

  // ── Mock branch ──────────────────────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const {
    activeTeacher,
    batches,
    mutoon,
    assignments,
    createAssignmentMock,
  } = useSabeel();

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [batchFilter, setBatchFilter] = useState<string>('all');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssignmentCategory>('all');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [modalOpen, setModalOpen] = useState(false);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const defaultBatch = assignedBatches[0] ?? batches[0];
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formBatchId, setFormBatchId] = useState<string>(defaultBatch?.id ?? 'batch-03');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formCategory, setFormCategory] = useState<AssignmentCategory>('daily_thathbeet');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formMutoonId, setFormMutoonId] = useState<string>(defaultBatch?.currentMutoonId ?? mutoon[0]?.id ?? 'matn-arbaeen-nawawiyyah');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formTitle, setFormTitle] = useState('');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formPortion, setFormPortion] = useState('');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formArabic, setFormArabic] = useState('');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formDueDate, setFormDueDate] = useState('2026-12-06 21:00');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formWeekNumber, setFormWeekNumber] = useState('14');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [formError, setFormError] = useState<string | null>(null);

  const selectedFormBatch = assignedBatches.find((b) => b.id === formBatchId) ?? assignedBatches[0];
  const isWeeklyEligible = Boolean(selectedFormBatch && selectedFormBatch.weeklyThathbeetEnabled && selectedFormBatch.completedMutoonIds.length > 0);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const availableMutoonForForm = useMemo(() => {
    if (!selectedFormBatch) return mutoon;
    if (formCategory === 'weekly_thathbeet') return mutoon.filter((m) => selectedFormBatch.completedMutoonIds.includes(m.id));
    return mutoon;
  }, [mutoon, selectedFormBatch, formCategory]);

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (!activeTeacher.assignedBatchIds.includes(a.batchId)) return false;
      if (batchFilter !== 'all' && a.batchId !== batchFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [assignments, activeTeacher.assignedBatchIds, batchFilter, categoryFilter]);

  const handleBatchChange = (nextBatchId: string) => {
    setFormBatchId(nextBatchId);
    const nextBatch = assignedBatches.find((b) => b.id === nextBatchId);
    const nextWeeklyEligible = Boolean(nextBatch && nextBatch.weeklyThathbeetEnabled && nextBatch.completedMutoonIds.length > 0);
    if (!nextWeeklyEligible && formCategory === 'weekly_thathbeet') { setFormCategory('daily_thathbeet'); if (nextBatch) setFormMutoonId(nextBatch.currentMutoonId); }
    else if (nextBatch && formCategory !== 'weekly_thathbeet') { setFormMutoonId(nextBatch.currentMutoonId); }
    setFormWeekNumber(nextBatch?.id === 'batch-04' ? '3' : '14');
  };

  const handleCategoryChange = (nextCat: AssignmentCategory) => {
    setFormCategory(nextCat);
    if (!selectedFormBatch) return;
    if (nextCat === 'weekly_thathbeet') { const firstCompleted = selectedFormBatch.completedMutoonIds[0]; if (firstCompleted) setFormMutoonId(firstCompleted); }
    else { setFormMutoonId(selectedFormBatch.currentMutoonId); }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formPortion.trim() || !formArabic.trim() || !formDueDate.trim()) { setFormError('Please fill in title, portion label, Arabic text excerpt, and due date.'); return; }
    if (formCategory === 'weekly_thathbeet' && !isWeeklyEligible) { setFormError('Weekly Thathbeet cannot be assigned to a batch that has not completed a prior Mutoon text.'); return; }
    createAssignmentMock({ batchId: formBatchId, mutoonId: formMutoonId, category: formCategory, title: formTitle.trim(), portionLabel: formPortion.trim(), arabicExcerpt: formArabic.trim(), dueDate: formDueDate.trim(), weekNumber: Number(formWeekNumber) || 1 });
    setCreatedNotice(`Assignment "${formTitle.trim()}" published to ${selectedFormBatch?.code ?? 'batch'}.`);
    setFormTitle(''); setFormPortion(''); setFormArabic(''); setFormError(null); setModalOpen(false);
  };

  const mockCategoryLabels: Record<AssignmentCategory, string> = {
    daily_thathbeet: 'Daily Thathbeet',
    new_memorization: 'New Memorization',
    weekly_thathbeet: 'Weekly Thathbeet',
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Assignment Planning · {assignedBatches.length} Assigned Batches</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Assignment Management</h1>
          <p className="text-sm text-[#525D56]">Create and manage Daily Thathbeet, New Memorization, and conditional Weekly Thathbeet assignments tailored to each batch&apos;s curriculum stage.</p>
        </div>
        <Button onClick={() => { setFormError(null); setModalOpen(true); }}><Plus className="w-4 h-4" /><span>Create Assignment</span></Button>
      </div>

      {createdNotice && (<div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3"><CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{createdNotice}</span></div>)}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter assignments by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Assigned Batches</option>
            {assignedBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} · {b.level}</option>))}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'all' | AssignmentCategory)} aria-label="Filter assignments by category" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]">
            <option value="all">All Categories</option>
            <option value="daily_thathbeet">Daily Thathbeet</option>
            <option value="new_memorization">New Memorization</option>
            <option value="weekly_thathbeet">Weekly Thathbeet</option>
          </select>
        </div>
        <p className="text-xs text-[#737B75] font-mono-tabular">{filteredAssignments.length} assignments</p>
      </div>

      {filteredAssignments.length === 0 ? (
        <EmptyState title="No assignments match the active filter" description="Select another batch or category, or create a new assignment for your cohorts." action={<Button size="sm" onClick={() => { setFormError(null); setModalOpen(true); }}>Create Assignment</Button>} />
      ) : (
        <div className="space-y-4">
          {filteredAssignments.map((assignment) => {
            const batch = batches.find((b) => b.id === assignment.batchId);
            const matn = mutoon.find((m) => m.id === assignment.mutoonId);
            return (
              <Card key={assignment.id}>
                <CardHeader title={assignment.title} subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''} · ${mockCategoryLabels[assignment.category]} · Week ${assignment.weekNumber}`} action={<div className="text-right"><p className="text-xs text-[#737B75]">Due Deadline</p><p className="text-xs font-mono-tabular font-medium text-[#202923]">{assignment.dueDate} ({assignment.timeZone})</p></div>} />
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">
                    <span>Assigned Portion: <strong className="text-[#202923] font-medium">{assignment.portionLabel}</strong></span>
                    {assignment.category === 'weekly_thathbeet' && (<span className="text-[#173D35] font-medium">Completed Matn Revision</span>)}
                  </div>
                  <ArabicTextBlock title="Assigned Matn Excerpt" sourceLabel={matn?.arabicTitle} text={assignment.arabicExcerpt} size="sm" />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Batch Assignment" description="Assign Daily Thathbeet, New Memorization, or eligible Weekly Thathbeet to one of your assigned cohorts.">
        <form id="create-assignment-form" onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span></div>)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Target Batch" htmlFor="assign-batch" required><Select id="assign-batch" value={formBatchId} onChange={(e) => handleBatchChange(e.target.value)}>{assignedBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.level}</option>))}</Select></FieldWrapper>
            <FieldWrapper label="Assignment Category" htmlFor="assign-category" required>
              <Select id="assign-category" value={formCategory} onChange={(e) => handleCategoryChange(e.target.value as AssignmentCategory)}>
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet" disabled={!isWeeklyEligible}>Weekly Thathbeet {!isWeeklyEligible ? '(Requires Completed Matn)' : ''}</option>
              </Select>
            </FieldWrapper>
          </div>
          <FieldWrapper label="Mutoon Text" htmlFor="assign-mutoon" required><Select id="assign-mutoon" value={formMutoonId} onChange={(e) => setFormMutoonId(e.target.value)}>{availableMutoonForForm.map((m) => (<option key={m.id} value={m.id}>{m.title} ({m.arabicTitle})</option>))}</Select></FieldWrapper>
          <FieldWrapper label="Assignment Title" htmlFor="assign-title" required><Input id="assign-title" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g., New Memorization — Hadith 19 & 20" /></FieldWrapper>
          <FieldWrapper label="Portion Label" htmlFor="assign-portion" required><Input id="assign-portion" value={formPortion} onChange={(e) => setFormPortion(e.target.value)} placeholder="e.g., Al-Arba'een: Hadith 19–20" /></FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Due Date & Time" htmlFor="assign-due" hint={selectedFormBatch?.timeZone} required><Input id="assign-due" value={formDueDate} onChange={(e) => setFormDueDate(e.target.value)} placeholder="YYYY-MM-DD HH:mm" /></FieldWrapper>
            <FieldWrapper label="Week Number" htmlFor="assign-week" required><Input id="assign-week" type="number" min={1} value={formWeekNumber} onChange={(e) => setFormWeekNumber(e.target.value)} /></FieldWrapper>
          </div>
          <FieldWrapper label="Arabic Matn Excerpt" htmlFor="assign-arabic" hint="Displayed RTL with Tashkeel inside the student recording workspace." required>
            <Textarea id="assign-arabic" dir="rtl" lang="ar" rows={3} className="font-arabic text-base leading-relaxed" value={formArabic} onChange={(e) => setFormArabic(e.target.value)} placeholder="أدخل نص المتن المطلوب مع التشكيل..." />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Publish Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
