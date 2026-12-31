'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Library, Plus, Trash2 } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminCourses } from '@/hooks/admin/useAdminCourses';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { DISCIPLINES, LEVELS } from '@/lib/mutoon-constants';
import type { ApiBatch, ApiCourseRow, ApiMutoonRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

type MutoonFormState = {
  title: string;
  arabicTitle: string;
  author: string;
  arabicAuthor: string;
  discipline: string;
  level: string;
  totalSections: string;
  totalLines: string;
  summary: string;
  sampleArabic: string;
  displayOrder: string;
  coverImageUrl: string;
  isActive: boolean;
};

const emptyForm = (): MutoonFormState => ({
  title: '',
  arabicTitle: '',
  author: '',
  arabicAuthor: '',
  discipline: 'Aqeedah',
  level: 'Foundational',
  totalSections: '4',
  totalLines: '40',
  summary: '',
  sampleArabic: '',
  displayOrder: '0',
  coverImageUrl: '',
  isActive: true,
});

type BatchCurriculumDraft = {
  assigned: boolean;
  status: ApiCourseRow['status'];
  orderIndex: number;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
};

function MutoonForm({
  form,
  setForm,
  onCancel,
  onSave,
  submitting,
  formError,
  editMode,
}: {
  form: MutoonFormState;
  setForm: React.Dispatch<React.SetStateAction<MutoonFormState>>;
  onCancel: () => void;
  onSave: (e: React.FormEvent) => void;
  submitting: boolean;
  formError: string | null;
  editMode: boolean;
}) {
  const patch = (k: Partial<MutoonFormState>) => setForm((prev) => ({ ...prev, ...k }));
  return (
    <form onSubmit={onSave} className="space-y-4">
      {formError && (
        <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
        <h3 className="text-sm font-semibold text-[#202923]">Text Identity</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="English Title" htmlFor="m-title" required>
            <Input
              id="m-title"
              value={form.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="e.g., Al-Usool As-Sittah"
            />
          </FieldWrapper>
          <FieldWrapper label="Arabic Title" htmlFor="m-ar" required>
            <Input
              id="m-ar"
              dir="rtl"
              lang="ar"
              className="font-arabic text-base"
              value={form.arabicTitle}
              onChange={(e) => patch({ arabicTitle: e.target.value })}
              placeholder="الأصول الستة"
            />
          </FieldWrapper>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="Author" htmlFor="m-author" required>
            <Input
              id="m-author"
              value={form.author}
              onChange={(e) => patch({ author: e.target.value })}
              placeholder="Imam Muhammad ibn Abd Al-Wahhab"
            />
          </FieldWrapper>
          <FieldWrapper label="Arabic Author Name" htmlFor="m-ar-author" required>
            <Input
              id="m-ar-author"
              dir="rtl"
              lang="ar"
              className="font-arabic text-base"
              value={form.arabicAuthor}
              onChange={(e) => patch({ arabicAuthor: e.target.value })}
              placeholder="الإمام محمد بن عبد الوهاب"
            />
          </FieldWrapper>
        </div>
      </section>

      <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
        <h3 className="text-sm font-semibold text-[#202923]">Curriculum Details</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <FieldWrapper label="Discipline" htmlFor="m-disc">
            <Select id="m-disc" value={form.discipline} onChange={(e) => patch({ discipline: e.target.value })}>
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Level" htmlFor="m-lvl">
            <Select id="m-lvl" value={form.level} onChange={(e) => patch({ level: e.target.value })}>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Sections" htmlFor="m-sec">
            <Input
              id="m-sec"
              type="number"
              min={1}
              value={form.totalSections}
              onChange={(e) => patch({ totalSections: e.target.value })}
            />
          </FieldWrapper>
          <FieldWrapper label="Total Lines" htmlFor="m-lines">
            <Input
              id="m-lines"
              type="number"
              min={1}
              value={form.totalLines}
              onChange={(e) => patch({ totalLines: e.target.value })}
            />
          </FieldWrapper>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Display Order" htmlFor="m-order">
            <Input
              id="m-order"
              type="number"
              min={0}
              value={form.displayOrder}
              onChange={(e) => patch({ displayOrder: e.target.value })}
            />
          </FieldWrapper>
          <FieldWrapper label="Cover Image URL" htmlFor="m-cover">
            <Input
              id="m-cover"
              value={form.coverImageUrl}
              onChange={(e) => patch({ coverImageUrl: e.target.value })}
              placeholder="https://..."
            />
          </FieldWrapper>
          <label className="flex items-center gap-2 pt-7 text-sm text-[#202923]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => patch({ isActive: e.target.checked })}
              className="accent-[#173D35]"
            />
            Active
          </label>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#202923]">Text Content</h3>
        <FieldWrapper label="Summary" htmlFor="m-sum" required>
          <Input
            id="m-sum"
            value={form.summary}
            onChange={(e) => patch({ summary: e.target.value })}
            placeholder="Brief overview of the matn and its place in the curriculum..."
          />
        </FieldWrapper>
        <FieldWrapper label="Sample Arabic Excerpt" htmlFor="m-excerpt">
          <Textarea
            id="m-excerpt"
            dir="rtl"
            lang="ar"
            rows={3}
            className="font-arabic text-base leading-relaxed"
            value={form.sampleArabic}
            onChange={(e) => patch({ sampleArabic: e.target.value })}
            placeholder="أدخل نص المتن مع التشكيل..."
          />
        </FieldWrapper>
      </section>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
          <Library className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{editMode ? 'Save Changes' : 'Save Mutoon Text'}</span>
        </Button>
      </div>
    </form>
  );
}

function RealAdminMutoonPage() {
  const mutoonQ = useAdminMutoon();
  const batchesQ = useAdminBatches();
  const coursesQ = useAdminCourses();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editRow, setEditRow] = useState<ApiMutoonRow | null>(null);
  const [form, setForm] = useState<MutoonFormState>(emptyForm());
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteRow, setDeleteRow] = useState<ApiMutoonRow | null>(null);
  const [manageBook, setManageBook] = useState<ApiMutoonRow | null>(null);
  const [batchDrafts, setBatchDrafts] = useState<Record<string, BatchCurriculumDraft>>({});

  if (mutoonQ.isLoading || batchesQ.isLoading || coursesQ.isLoading) {
    return <QuerySkeleton text="Loading Mutoon library…" />;
  }
  if (mutoonQ.error) {
    return <QueryError error={mutoonQ.error} onRetry={() => void mutoonQ.refetch()} />;
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }
  if (coursesQ.error) {
    return <QueryError error={coursesQ.error} onRetry={() => void coursesQ.refetch()} />;
  }

  const mutoon = mutoonQ.data ?? [];
  const batches: ApiBatch[] = batchesQ.data ?? [];
  const courses: ApiCourseRow[] = coursesQ.data ?? [];

  const openBatchCurriculum = (book: ApiMutoonRow) => {
    const assigned = new Map(
      courses.filter((course) => course.mutoonId === book.id).map((course) => [course.batchId, course]),
    );
    setBatchDrafts(Object.fromEntries(batches.map((batch) => {
      const course = assigned.get(batch.id);
      return [batch.id, {
        assigned: Boolean(course),
        status: course?.status ?? 'upcoming',
        orderIndex: course?.orderIndex ?? book.displayOrder,
        progressPercent: course?.progressPercent ?? 0,
        completedLessons: course?.completedLessons ?? 0,
        totalLessons: course?.totalLessons ?? 0,
      }];
    })));
    setFormError(null);
    setManageBook(book);
  };

  const saveBatchCurriculum = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!manageBook) return;
    setSubmitting(true);
    setFormError(null);
    try {
      for (const batch of batches) {
        const draft = batchDrafts[batch.id];
        const existing = courses.find((course) => course.batchId === batch.id && course.mutoonId === manageBook.id);
        if (draft.assigned && existing) {
          await apiFetch(`/api/admin/courses/${existing.id}`, {
            method: 'PUT',
            body: {
              status: draft.status,
              orderIndex: draft.orderIndex,
              progressPercent: draft.progressPercent,
              completedLessons: draft.completedLessons,
              totalLessons: draft.totalLessons,
            },
          });
        } else if (draft.assigned) {
          const result = await apiFetch<{ id: string }>('/api/admin/courses', {
            method: 'POST',
            body: { batchId: batch.id, mutoonId: manageBook.id, status: draft.status, orderIndex: draft.orderIndex },
          });
          await apiFetch(`/api/admin/courses/${result.id}`, {
            method: 'PUT',
            body: {
              orderIndex: draft.orderIndex,
              progressPercent: draft.progressPercent,
              completedLessons: draft.completedLessons,
              totalLessons: draft.totalLessons,
            },
          });
        } else if (existing) {
          await apiFetch(`/api/admin/courses/${existing.id}`, { method: 'DELETE' });
        }
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'mutoon'] });
      setNotice(`Saved batch curriculum for "${manageBook.title}".`);
      setManageBook(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save batch curriculum.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAddModal = () => {
    setForm(emptyForm());
    setFormError(null);
    setAddOpen(true);
  };

  const openEditModal = (row: ApiMutoonRow) => {
    setEditRow(row);
    setForm({
      title: row.title,
      arabicTitle: row.arabicTitle,
      author: row.author,
      arabicAuthor: row.arabicAuthor,
      discipline: row.discipline,
      level: row.level,
      totalSections: String(row.totalSections),
      totalLines: String(row.totalLinesOrItems),
      summary: row.summary,
      sampleArabic: row.sampleArabicExcerpt ?? '',
      displayOrder: String(row.displayOrder ?? 0),
      coverImageUrl: row.coverImageUrl ?? '',
      isActive: row.isActive ?? true,
    });
    setFormError(null);
  };

  const buildBody = (f: MutoonFormState) => ({
    title: f.title.trim(),
    arabicTitle: f.arabicTitle.trim(),
    author: f.author.trim(),
    arabicAuthor: f.arabicAuthor.trim(),
    discipline: f.discipline,
    level: f.level,
    totalSections: Number(f.totalSections) || 4,
    totalLinesOrItems: Number(f.totalLines) || 40,
    summary: f.summary.trim(),
    sampleArabicExcerpt: f.sampleArabic.trim() || undefined,
    displayOrder: Number(f.displayOrder) || 0,
    coverImageUrl: f.coverImageUrl.trim() || null,
    isActive: f.isActive,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/admin/mutoon', { method: 'POST', body: buildBody(form) });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'mutoon'] });
      setNotice(`Added "${form.title.trim()}" to the Sabeel Mutoon Library.`);
      setAddOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add Mutoon text.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch(`/api/admin/mutoon/${editRow.id}`, {
        method: 'PUT',
        body: buildBody(form),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'mutoon'] });
      setNotice(`Updated "${form.title.trim()}".`);
      setEditRow(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update Mutoon text.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteRow) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/mutoon/${deleteRow.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'mutoon'] });
      setNotice(`Deleted "${deleteRow.title}".`);
      setDeleteRow(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Deletion was prevented. You can deactivate this Mutoon instead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Classical Texts Catalog · {mutoon.length} Registered Mutoon
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Mutoon Library Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Maintain verified Arabic texts, scholarly metadata, and section counts assigned across
            Sabeelun Najaah cohorts.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Mutoon Text</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-5">
        {mutoon.map((book) => (
          <Card key={book.id}>
            <CardHeader
              title={book.title}
              subtitle={`${book.author} · ${book.discipline} · ${book.level}`}
              action={
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono-tabular text-[#737B75]">
                    {book.totalSections} sections · {book.totalLinesOrItems} items
                  </span>
                  <Button variant="outline" size="sm" onClick={() => openBatchCurriculum(book)}>
                    Manage Batches
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEditModal(book)}>
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteRow(book)}>
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              }
            />
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#525D56]">{book.summary}</p>
              <p className="text-xs text-[#737B75]">
                Assigned to {courses.filter((course) => course.mutoonId === book.id).length} batch(es)
              </p>
              {book.sampleArabicExcerpt && (
                <ArabicTextBlock
                  title={book.arabicTitle}
                  sourceLabel={book.arabicAuthor}
                  text={book.sampleArabicExcerpt}
                  size="sm"
                />
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Register Classical Matn"
        description="Add a new Mutoon text with RTL Arabic excerpt for assignment across batches."
      >
        <MutoonForm
          form={form}
          setForm={setForm}
          onCancel={() => setAddOpen(false)}
          onSave={(e) => void handleAdd(e)}
          submitting={submitting}
          formError={formError}
          editMode={false}
        />
      </Modal>

      <Modal
        open={Boolean(editRow)}
        onClose={() => setEditRow(null)}
        title={`Edit Matn — ${editRow?.title ?? ''}`}
        description="Update Mutoon text metadata and Arabic excerpt."
      >
        <MutoonForm
          form={form}
          setForm={setForm}
          onCancel={() => setEditRow(null)}
          onSave={(e) => void handleEdit(e)}
          submitting={submitting}
          formError={formError}
          editMode
        />
      </Modal>

      <Modal
        open={Boolean(manageBook)}
        onClose={() => setManageBook(null)}
        title={`Batch curriculum — ${manageBook?.title ?? ''}`}
        description="Choose batches for this Mutoon and configure each batch's progression independently."
        size="lg"
      >
        <form onSubmit={(event) => void saveBatchCurriculum(event)} className="space-y-4">
          {formError && (
            <div className="text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              {formError}
            </div>
          )}
          <div className="space-y-3">
            {batches.map((batch) => {
              const draft = batchDrafts[batch.id];
              if (!draft) return null;
              return (
                <section key={batch.id} className="rounded-lg border border-[#E7E9E3] p-3 space-y-3">
                  <label className="flex items-center gap-2 text-sm font-medium text-[#202923]">
                    <input
                      type="checkbox"
                      checked={draft.assigned}
                      onChange={(event) => setBatchDrafts((previous) => ({
                        ...previous,
                        [batch.id]: { ...previous[batch.id], assigned: event.target.checked },
                      }))}
                      className="accent-[#173D35]"
                    />
                    {batch.code} — {batch.name} ({batch.status})
                  </label>
                  {draft.assigned && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pl-6">
                      <FieldWrapper label="Progression" htmlFor={`m-status-${batch.id}`}>
                        <Select
                          id={`m-status-${batch.id}`}
                          value={draft.status}
                          onChange={(event) => setBatchDrafts((previous) => ({
                            ...previous,
                            [batch.id]: { ...previous[batch.id], status: event.target.value as BatchCurriculumDraft['status'] },
                          }))}
                        >
                          <option value="upcoming">Upcoming</option>
                          <option value="active">Active</option>
                          <option value="completed">Completed</option>
                        </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Order" htmlFor={`m-order-${batch.id}`}>
                        <Input
                          id={`m-order-${batch.id}`}
                          type="number"
                          min={0}
                          value={draft.orderIndex}
                          onChange={(event) => setBatchDrafts((previous) => ({
                            ...previous,
                            [batch.id]: { ...previous[batch.id], orderIndex: Number(event.target.value) || 0 },
                          }))}
                        />
                      </FieldWrapper>
                      <FieldWrapper label="Progress %" htmlFor={`m-progress-${batch.id}`}>
                        <Input
                          id={`m-progress-${batch.id}`}
                          type="number"
                          min={0}
                          max={100}
                          value={draft.progressPercent}
                          onChange={(event) => setBatchDrafts((previous) => ({
                            ...previous,
                            [batch.id]: { ...previous[batch.id], progressPercent: Number(event.target.value) || 0 },
                          }))}
                        />
                      </FieldWrapper>
                      <FieldWrapper label="Completed lessons" htmlFor={`m-completed-${batch.id}`}>
                        <Input
                          id={`m-completed-${batch.id}`}
                          type="number"
                          min={0}
                          value={draft.completedLessons}
                          onChange={(event) => setBatchDrafts((previous) => ({
                            ...previous,
                            [batch.id]: { ...previous[batch.id], completedLessons: Number(event.target.value) || 0 },
                          }))}
                        />
                      </FieldWrapper>
                      <FieldWrapper label="Total lessons" htmlFor={`m-total-${batch.id}`}>
                        <Input
                          id={`m-total-${batch.id}`}
                          type="number"
                          min={0}
                          value={draft.totalLessons}
                          onChange={(event) => setBatchDrafts((previous) => ({
                            ...previous,
                            [batch.id]: { ...previous[batch.id], totalLessons: Number(event.target.value) || 0 },
                          }))}
                        />
                      </FieldWrapper>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <div className="flex justify-end gap-3 border-t border-[#E7E9E3] pt-3">
            <Button variant="outline" size="sm" onClick={() => setManageBook(null)}>Cancel</Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>Save Batch Curriculum</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteRow)}
        onClose={() => setDeleteRow(null)}
        onConfirm={() => void handleDelete()}
        title={`Delete ${deleteRow?.title ?? 'Mutoon'}?`}
        message={
          deleteRow?.usedByBatchIds?.length
            ? 'Permanent deletion is restricted because this Mutoon is assigned to batches or has protected academic records. Deactivate it instead to preserve historical records.'
            : 'Permanent deletion is allowed only if no protected batch or academic records remain.'
        }
        confirmLabel="Delete Mutoon"
        variant="danger"
      />
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';
import { MutoonBook } from '@/types/domain';

function MockAdminMutoonPage() {
  const { mutoon, createMutoonMock } = useSabeel();

  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [arabicTitle, setArabicTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [arabicAuthor, setArabicAuthor] = useState('');
  const [discipline, setDiscipline] = useState<MutoonBook['discipline']>('Aqeedah');
  const [level, setLevel] = useState<MutoonBook['level']>('Foundational');
  const [totalSections, setTotalSections] = useState('4');
  const [totalLines, setTotalLines] = useState('40');
  const [summary, setSummary] = useState('');
  const [sampleArabic, setSampleArabic] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setTitle('');
    setArabicTitle('');
    setAuthor('');
    setArabicAuthor('');
    setDiscipline('Aqeedah');
    setLevel('Foundational');
    setTotalSections('4');
    setTotalLines('40');
    setSummary('');
    setSampleArabic('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !arabicTitle.trim() || !author.trim() || !sampleArabic.trim()) {
      setFormError('Please provide English/Arabic titles, author, and an Arabic matn excerpt.');
      return;
    }

    createMutoonMock({
      title: title.trim(),
      arabicTitle: arabicTitle.trim(),
      author: author.trim(),
      arabicAuthor: arabicAuthor.trim() || author.trim(),
      discipline,
      level,
      totalSections: Number(totalSections) || 4,
      totalLinesOrItems: Number(totalLines) || 40,
      summary: summary.trim() || 'Classical Mutoon text included in Sabeelun Najaah.',
      sampleArabicExcerpt: sampleArabic.trim(),
    });
    setNotice(`Added "${title.trim()}" to the Sabeel Mutoon Library.`);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Classical Texts Catalog · {mutoon.length} Registered Mutoon
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Mutoon Library Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Maintain verified Arabic texts, scholarly metadata, and section counts assigned across
            Sabeelun Najaah cohorts.
          </p>
        </div>

        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Mutoon Text</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="space-y-5">
        {mutoon.map((book) => (
          <Card key={book.id}>
            <CardHeader
              title={book.title}
              subtitle={`${book.author} · ${book.discipline} · ${book.level}`}
              action={
                <span className="text-xs font-mono-tabular text-[#737B75]">
                  {book.totalSections} sections · {book.totalLinesOrItems} items
                </span>
              }
            />
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#525D56]">{book.summary}</p>
              <ArabicTextBlock
                title={book.arabicTitle}
                sourceLabel={book.arabicAuthor}
                text={book.sampleArabicExcerpt}
                size="sm"
              />
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Classical Matn"
        description="Add a new Mutoon text with RTL Arabic excerpt for assignment across batches."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Text Identity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="English Title" htmlFor="m-title" required>
              <Input
                id="m-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Al-Usool As-Sittah"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Title" htmlFor="m-ar" required>
              <Input
                id="m-ar"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={arabicTitle}
                onChange={(e) => setArabicTitle(e.target.value)}
                placeholder="الأصول الستة"
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Author" htmlFor="m-author" required>
              <Input
                id="m-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Imam Muhammad ibn Abd Al-Wahhab"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Author Name" htmlFor="m-ar-author">
              <Input
                id="m-ar-author"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={arabicAuthor}
                onChange={(e) => setArabicAuthor(e.target.value)}
                placeholder="الإمام محمد بن عبد الوهاب"
              />
            </FieldWrapper>
          </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Curriculum Details</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <FieldWrapper label="Discipline" htmlFor="m-disc">
              <Select
                id="m-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as MutoonBook['discipline'])}
              >
                <option value="Aqeedah">Aqeedah</option>
                <option value="Hadith">Hadith</option>
                <option value="Fiqh">Fiqh</option>
                <option value="Nahw">Nahw</option>
                <option value="Mustalah">Mustalah</option>
                <option value="Adab">Adab</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Level" htmlFor="m-lvl">
              <Select
                id="m-lvl"
                value={level}
                onChange={(e) => setLevel(e.target.value as MutoonBook['level'])}
              >
                <option value="Foundational">Foundational</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Sections" htmlFor="m-sec">
              <Input
                id="m-sec"
                type="number"
                min={1}
                value={totalSections}
                onChange={(e) => setTotalSections(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Total Lines" htmlFor="m-lines">
              <Input
                id="m-lines"
                type="number"
                min={1}
                value={totalLines}
                onChange={(e) => setTotalLines(e.target.value)}
              />
            </FieldWrapper>
          </div>

          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Text Content</h3>
          <FieldWrapper label="Summary" htmlFor="m-sum">
            <Input
              id="m-sum"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Brief overview of the matn and its place in the curriculum..."
            />
          </FieldWrapper>

          <FieldWrapper label="Sample Arabic Excerpt" htmlFor="m-excerpt" required>
            <Textarea
              id="m-excerpt"
              dir="rtl"
              lang="ar"
              rows={3}
              className="font-arabic text-base leading-relaxed"
              value={sampleArabic}
              onChange={(e) => setSampleArabic(e.target.value)}
              placeholder="أدخل نص المتن مع التشكيل..."
            />
          </FieldWrapper>

          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <Library className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Mutoon Text</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminMutoonPage() {
  if (!isMock) return <RealAdminMutoonPage />;
  return <MockAdminMutoonPage />;
}
