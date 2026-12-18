'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { AssignmentCategory } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminAssignments } from '@/hooks/admin/useAdminAssignments';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiAssignment, ApiAssignmentCategory } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const CATEGORY_LABELS: Record<ApiAssignmentCategory, string> = {
  daily_thathbeet: 'Daily Thathbeet',
  new_memorization: 'New Memorization',
  weekly_thathbeet: 'Weekly Thathbeet',
};

// ── Real-mode component ───────────────────────────────────────────────────────
function RealAdminAssignmentsPage() {
  const queryClient = useQueryClient();
  const batchesQ = useAdminBatches();
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ApiAssignmentCategory>('all');
  const assignmentsQ = useAdminAssignments(
    batchFilter !== 'all'
      ? { batchId: batchFilter }
      : categoryFilter !== 'all'
      ? { category: categoryFilter }
      : undefined
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const batches = batchesQ.data ?? [];
  const assignments: ApiAssignment[] = assignmentsQ.data ?? [];

  const [formBatchId, setFormBatchId] = useState('');
  const [formCategory, setFormCategory] = useState<ApiAssignmentCategory>('daily_thathbeet');
  const [title, setTitle] = useState('');
  const [portion, setPortion] = useState('');
  const [arabicExcerpt, setArabicExcerpt] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [weekNumber, setWeekNumber] = useState('1');

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      if (batchFilter !== 'all' && a.batchId !== batchFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [assignments, batchFilter, categoryFilter]);

  const openModal = () => {
    setFormBatchId(batches[0]?.id ?? '');
    setFormCategory('daily_thathbeet');
    setTitle('');
    setPortion('');
    setArabicExcerpt('');
    setDueDate('');
    setWeekNumber('1');
    setFormError(null);
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !portion.trim() || !arabicExcerpt.trim() || !dueDate.trim()) {
      setFormError('Please complete title, portion label, Arabic text, and due deadline.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/admin/assignments', {
        method: 'POST',
        body: {
          batchId: formBatchId,
          category: formCategory,
          title: title.trim(),
          portionLabel: portion.trim(),
          arabicExcerpt: arabicExcerpt.trim(),
          dueDate: dueDate.trim(),
          weekNumber: Number(weekNumber) || 1,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'assignments'] });
      const batch = batches.find((b) => b.id === formBatchId);
      setNotice(`Published assignment "${title.trim()}" to ${batch?.code ?? 'batch'}.`);
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQ.isLoading) return <QuerySkeleton text="جارٍ تحميل الواجبات…" />;
  if (batchesQ.error)
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Program-Wide Assignments · Daily Thathbeet, New Memorization &amp; Conditional Weekly
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Assignment Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Manage Daily Thathbeet, New Memorization, and conditional Weekly Thathbeet across all
            batches, enforcing completed-Mutoon rules automatically.
          </p>
        </div>

        <Button onClick={openModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Assignment</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter by batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'daily_thathbeet', label: 'Daily Thathbeet' },
                { id: 'new_memorization', label: 'New Memorization' },
                { id: 'weekly_thathbeet', label: 'Weekly Thathbeet' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  categoryFilter === tab.id
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {assignmentsQ.isLoading ? '…' : `${filtered.length} assignment(s)`}
        </span>
      </div>

      {assignmentsQ.isLoading ? (
        <QuerySkeleton text="جارٍ تحميل الواجبات…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assignments match the active filter"
          description="Try another batch or category, or create a new assignment."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((assignment) => {
            const batch = batches.find((b) => b.id === assignment.batchId);

            return (
              <Card key={assignment.id}>
                <CardHeader
                  title={assignment.title}
                  subtitle={`${batch?.code ?? assignment.batchId} · ${CATEGORY_LABELS[assignment.category]} · Week ${assignment.weekNumber}`}
                  action={
                    <div className="text-right">
                      <p className="text-xs text-[#737B75]">Due Deadline</p>
                      <p className="text-xs font-mono-tabular font-medium text-[#202923]">
                        {assignment.dueDate}
                      </p>
                    </div>
                  }
                />
                <div className="mt-4 space-y-3">
                  <div className="text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                    <span>
                      Portion: <strong className="text-[#202923]">{assignment.portionLabel}</strong>
                    </span>
                    {assignment.category === 'weekly_thathbeet' && (
                      <span className="text-[#173D35] font-medium">Completed Matn Revision</span>
                    )}
                  </div>
                  <ArabicTextBlock
                    title="Assigned Matn Excerpt"
                    text={assignment.arabicExcerpt}
                    size="sm"
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Assignment"
        description="Assign Daily Thathbeet, New Memorization, or eligible Weekly Thathbeet to a cohort."
      >
        <form onSubmit={(e) => { void handleCreate(e); }} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Target Batch" htmlFor="aa-batch" required>
              <Select
                id="aa-batch"
                value={formBatchId}
                onChange={(e) => setFormBatchId(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Category" htmlFor="aa-cat" required>
              <Select
                id="aa-cat"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as ApiAssignmentCategory)}
              >
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet">Weekly Thathbeet</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Title" htmlFor="aa-title" required>
            <Input
              id="aa-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Daily Thathbeet — Hadith 14–18"
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Portion Label" htmlFor="aa-portion" required>
              <Input
                id="aa-portion"
                value={portion}
                onChange={(e) => setPortion(e.target.value)}
                placeholder="Hadith 14–18"
              />
            </FieldWrapper>
            <FieldWrapper label="Due Date" htmlFor="aa-due" required>
              <Input
                id="aa-due"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                placeholder="2026-12-08T21:00:00Z"
              />
            </FieldWrapper>
            <FieldWrapper label="Week" htmlFor="aa-week" required>
              <Input
                id="aa-week"
                type="number"
                min={1}
                value={weekNumber}
                onChange={(e) => setWeekNumber(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Arabic Matn Excerpt" htmlFor="aa-arabic" required>
            <Textarea
              id="aa-arabic"
              dir="rtl"
              lang="ar"
              rows={3}
              className="font-arabic text-base"
              value={arabicExcerpt}
              onChange={(e) => setArabicExcerpt(e.target.value)}
              placeholder="أدخل نص المتن مع التشكيل..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? 'Publishing…' : 'Publish Assignment'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Mock-mode component (unchanged) ──────────────────────────────────────────
function MockAdminAssignmentsPage() {
  const { batches, mutoon, assignments, createAssignmentMock } = useSabeel();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AssignmentCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [formBatchId, setFormBatchId] = useState(batches[0]?.id ?? 'batch-03');
  const [formCategory, setFormCategory] = useState<AssignmentCategory>('daily_thathbeet');
  const [formMutoonId, setFormMutoonId] = useState(
    batches[0]?.currentMutoonId ?? mutoon[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [portion, setPortion] = useState('');
  const [arabicExcerpt, setArabicExcerpt] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-08 21:00');
  const [weekNumber, setWeekNumber] = useState('14');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedFormBatch = batches.find((b) => b.id === formBatchId) ?? batches[0];
  const isWeeklyEligible = Boolean(
    selectedFormBatch &&
      selectedFormBatch.weeklyThathbeetEnabled &&
      selectedFormBatch.completedMutoonIds.length > 0
  );

  const availableMutoon = useMemo(() => {
    if (!selectedFormBatch) return mutoon;
    if (formCategory === 'weekly_thathbeet') {
      return mutoon.filter((m) => selectedFormBatch.completedMutoonIds.includes(m.id));
    }
    return mutoon;
  }, [mutoon, selectedFormBatch, formCategory]);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      if (batchFilter !== 'all' && a.batchId !== batchFilter) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [assignments, batchFilter, categoryFilter]);

  const handleBatchChange = (nextId: string) => {
    setFormBatchId(nextId);
    const nextBatch = batches.find((b) => b.id === nextId);
    const eligible = Boolean(
      nextBatch && nextBatch.weeklyThathbeetEnabled && nextBatch.completedMutoonIds.length > 0
    );
    if (!eligible && formCategory === 'weekly_thathbeet') {
      setFormCategory('daily_thathbeet');
    }
    if (nextBatch) setFormMutoonId(nextBatch.currentMutoonId);
  };

  const handleCategoryChange = (nextCat: AssignmentCategory) => {
    setFormCategory(nextCat);
    if (!selectedFormBatch) return;
    if (nextCat === 'weekly_thathbeet') {
      const firstCompleted = selectedFormBatch.completedMutoonIds[0];
      if (firstCompleted) setFormMutoonId(firstCompleted);
    } else {
      setFormMutoonId(selectedFormBatch.currentMutoonId);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !portion.trim() || !arabicExcerpt.trim() || !dueDate.trim()) {
      setFormError('Please complete title, portion label, Arabic text, and due deadline.');
      return;
    }
    if (formCategory === 'weekly_thathbeet' && !isWeeklyEligible) {
      setFormError('Weekly Thathbeet requires a completed prior Mutoon text for this batch.');
      return;
    }

    createAssignmentMock({
      batchId: formBatchId,
      mutoonId: formMutoonId,
      category: formCategory,
      title: title.trim(),
      portionLabel: portion.trim(),
      arabicExcerpt: arabicExcerpt.trim(),
      dueDate: dueDate.trim(),
      weekNumber: Number(weekNumber) || 1,
    });
    setNotice(`Published assignment "${title.trim()}" to ${selectedFormBatch?.code ?? 'batch'}.`);
    setTitle('');
    setPortion('');
    setArabicExcerpt('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Program-Wide Assignments · Daily Thathbeet, New Memorization &amp; Conditional Weekly
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Assignment Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Manage Daily Thathbeet, New Memorization, and conditional Weekly Thathbeet across all
            batches, enforcing completed-Mutoon rules automatically.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Assignment</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter by batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'daily_thathbeet', label: 'Daily Thathbeet' },
                { id: 'new_memorization', label: 'New Memorization' },
                { id: 'weekly_thathbeet', label: 'Weekly Thathbeet' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  categoryFilter === tab.id
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {filtered.length} assignment(s)
        </span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assignments match the active filter"
          description="Try another batch or category, or create a new assignment."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((assignment) => {
            const batch = batches.find((b) => b.id === assignment.batchId);
            const matn = mutoon.find((m) => m.id === assignment.mutoonId);

            return (
              <Card key={assignment.id}>
                <CardHeader
                  title={assignment.title}
                  subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''} · ${CATEGORY_LABELS[assignment.category]} · Week ${assignment.weekNumber}`}
                  action={
                    <div className="text-right">
                      <p className="text-xs text-[#737B75]">Due Deadline</p>
                      <p className="text-xs font-mono-tabular font-medium text-[#202923]">
                        {assignment.dueDate} ({assignment.timeZone})
                      </p>
                    </div>
                  }
                />
                <div className="mt-4 space-y-3">
                  <div className="text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 flex items-center justify-between">
                    <span>
                      Portion: <strong className="text-[#202923]">{assignment.portionLabel}</strong>
                    </span>
                    {assignment.category === 'weekly_thathbeet' && (
                      <span className="text-[#173D35] font-medium">Completed Matn Revision</span>
                    )}
                  </div>
                  <ArabicTextBlock
                    title="Assigned Matn Excerpt"
                    sourceLabel={matn?.arabicTitle}
                    text={assignment.arabicExcerpt}
                    size="sm"
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Assignment"
        description="Assign Daily Thathbeet, New Memorization, or eligible Weekly Thathbeet to a cohort."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Target Batch" htmlFor="aa-batch" required>
              <Select
                id="aa-batch"
                value={formBatchId}
                onChange={(e) => handleBatchChange(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.level}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Category" htmlFor="aa-cat" required>
              <Select
                id="aa-cat"
                value={formCategory}
                onChange={(e) => handleCategoryChange(e.target.value as AssignmentCategory)}
              >
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet" disabled={!isWeeklyEligible}>
                  Weekly Thathbeet {!isWeeklyEligible ? '(Requires Completed Matn)' : ''}
                </option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Mutoon Text" htmlFor="aa-mutoon" required>
            <Select
              id="aa-mutoon"
              value={formMutoonId}
              onChange={(e) => setFormMutoonId(e.target.value)}
            >
              {availableMutoon.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          {formCategory === 'weekly_thathbeet' && (
            <div className="text-xs text-[#173D35] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
              Completed courses require full-book audio recordings in Weekly Thathbeet only (no
              exams).
            </div>
          )}

          <FieldWrapper label="Title" htmlFor="aa-title" required>
            <Input
              id="aa-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Daily Thathbeet — Hadith 14–18"
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Portion Label" htmlFor="aa-portion" required>
              <Input
                id="aa-portion"
                value={portion}
                onChange={(e) => setPortion(e.target.value)}
                placeholder="Hadith 14–18"
              />
            </FieldWrapper>
            <FieldWrapper label="Due Date" htmlFor="aa-due" required>
              <Input
                id="aa-due"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Week" htmlFor="aa-week" required>
              <Input
                id="aa-week"
                type="number"
                min={1}
                value={weekNumber}
                onChange={(e) => setWeekNumber(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Arabic Matn Excerpt" htmlFor="aa-arabic" required>
            <Textarea
              id="aa-arabic"
              dir="rtl"
              lang="ar"
              rows={3}
              className="font-arabic text-base"
              value={arabicExcerpt}
              onChange={(e) => setArabicExcerpt(e.target.value)}
              placeholder="أدخل نص المتن مع التشكيل..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Publish Assignment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminAssignmentsPage() {
  if (!isMock) return <RealAdminAssignmentsPage />;
  return <MockAdminAssignmentsPage />;
}
