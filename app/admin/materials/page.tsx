'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Plus,
} from 'lucide-react';
import { LessonMaterial } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import {
  WeeklyPortionPackModal,
  WeeklyPortionPackListItem,
} from '@/components/shared/WeeklyPortionPackModal';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { WeeklyPortionManager } from '@/features/teacher/WeeklyPortionManager';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminWeeklyPortions } from '@/hooks/admin/useAdminWeeklyPortions';
import { useAdminLessons } from '@/hooks/admin/useAdminLessons';
import { useAdminCourses } from '@/hooks/admin/useAdminCourses';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyPortionRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode weekly packs panel ──────────────────────────────────────────────
function RealWeeklyPacksPanel() {
  const queryClient = useQueryClient();
  const portionsQ = useAdminWeeklyPortions();
  const batchesQ = useAdminBatches();
  const coursesQ = useAdminCourses();
  const mutoonQ = useAdminMutoon();

  const [modalOpen, setModalOpen] = useState(false);
  const [editPack, setEditPack] = useState<ApiWeeklyPortionRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const batches = batchesQ.data ?? [];
  const portions: ApiWeeklyPortionRow[] = portionsQ.data ?? [];

  const isLoading = portionsQ.isLoading || batchesQ.isLoading;
  const loadError = portionsQ.error ?? batchesQ.error;

  if (isLoading) return <QuerySkeleton text="جارٍ تحميل الحصص الأسبوعية…" />;
  if (loadError)
    return <QueryError error={loadError} onRetry={() => void portionsQ.refetch()} />;

  function openCreate() {
    setEditPack(null);
    setModalOpen(true);
  }

  function openEdit(pack: ApiWeeklyPortionRow) {
    setEditPack(pack);
    setModalOpen(true);
  }

  function handleSuccess() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'weekly-portions'] });
    setNotice(editPack ? 'Weekly package updated.' : 'Weekly package created.');
    setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#173D35]">
            Weekly Portion Packs
          </h2>
          <p className="text-sm text-[#525D56] mt-0.5">
            Photo, audio, Sharh, and assignment in one package.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Weekly Package</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {portions.length === 0 ? (
        <EmptyState
          title="No weekly portion packs yet"
          description="Create the first package to publish it to students."
        />
      ) : (
        portions.map((pack) => {
          const batch = batches.find((b) => b.id === pack.batchId);
          return (
            <WeeklyPortionPackListItem
              key={pack.id}
              pack={pack}
              batchCode={batch?.code ?? pack.batchId}
              onEdit={openEdit}
            />
          );
        })
      )}

      <WeeklyPortionPackModal
        key={modalOpen ? (editPack?.id ?? 'new') : 'closed'}
        mode="admin"
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editPack={editPack}
        batches={batches}
        allCourses={coursesQ.data ?? []}
        allMutoon={mutoonQ.data ?? []}
        onSuccess={handleSuccess}
      />
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminMaterialsPage() {
  const [activeTab, setActiveTab] = useState<'weekly_packs' | 'lessons'>('weekly_packs');

  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [courseId, setCourseId] = useState('');
  const [mutoonId, setMutoonId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonArabicTitle, setLessonArabicTitle] = useState('');
  const [assignedPortion, setAssignedPortion] = useState('');
  const [materialType, setMaterialType] = useState<LessonMaterial['type']>('arabic_text');
  const [materialTitle, setMaterialTitle] = useState('');
  const [arabicContent, setArabicContent] = useState('');
  const [description, setDescription] = useState('');
  const [pageReference, setPageReference] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const lessonsQ = useAdminLessons(courseFilter !== 'all' ? courseFilter : undefined);
  const coursesQ = useAdminCourses();
  const batchesQ = useAdminBatches();
  const mutoonQ = useAdminMutoon();
  const queryClient = useQueryClient();

  const courses = coursesQ.data ?? [];
  const batches = batchesQ.data ?? [];
  const visibleLessons = lessonsQ.data ?? [];

  const openAddModal = () => {
    const firstCourseId = courseFilter !== 'all' ? courseFilter : (courses[0]?.id ?? '');
    setCourseId(firstCourseId);
    setMutoonId(mutoonQ.data?.[0]?.id ?? '');
    setLessonTitle('');
    setLessonArabicTitle('');
    setAssignedPortion('');
    setMaterialType('arabic_text');
    setMaterialTitle('');
    setArabicContent('');
    setDescription('');
    setPageReference('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !assignedPortion.trim() || !materialTitle.trim()) {
      setFormError('Please fill in lesson title, assigned portion, and material title.');
      return;
    }
    if (!courseId) {
      setFormError('Please select a course.');
      return;
    }
    if (!mutoonId) {
      setFormError('Please select a Mutoon.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const courseLessons = (lessonsQ.data ?? []).filter((l) => l.courseId === courseId);
      await apiFetch('/api/admin/lessons', {
        method: 'POST',
        body: {
          courseId,
          mutoonId,
          orderIndex: courseLessons.length,
          title: lessonTitle.trim(),
          arabicTitle: lessonArabicTitle.trim() || lessonTitle.trim(),
          assignedPortion: assignedPortion.trim(),
          materials: [
            {
              type: materialType,
              title: materialTitle.trim(),
              arabicContent: arabicContent.trim() || undefined,
              description: description.trim() || undefined,
              pageReference: pageReference.trim() || undefined,
            },
          ],
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'lessons'] });
      setNotice(`Added lesson "${lessonTitle.trim()}" and learning material.`);
      setModalOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save lesson material.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('weekly_packs')}
          className={`px-3.5 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'weekly_packs'
              ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
              : 'text-[#525D56] hover:text-[#202923]'
          }`}
        >
          Weekly Portion Packs (Photo, Audio &amp; Sharh)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('lessons')}
          className={`px-3.5 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
            activeTab === 'lessons'
              ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
              : 'text-[#525D56] hover:text-[#202923]'
          }`}
        >
          Course Lesson Library
        </button>
      </div>

      {activeTab === 'weekly_packs' ? (
        isMock ? (
          <WeeklyPortionManager mode="admin" />
        ) : (
          <RealWeeklyPacksPanel />
        )
      ) : (
        <>
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Arabic Texts, Shaykh Audio &amp; PDFs · {lessonsQ.data?.length ?? 0} Lessons
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Arabic Learning Materials &amp; Lessons
          </h1>
          <p className="text-sm text-[#525D56]">
            Publish verified Arabic Mutoon portions, Shaykh Sa&apos;eed Hassan audio explanations,
            Shaykh Al-Fawzan PDF sheets, and annotated book references per course.
          </p>
        </div>

        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Lesson Material</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          aria-label="Filter lessons by course"
          className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
        >
          <option value="all">All Courses ({lessonsQ.data?.length ?? 0})</option>
          {courses.map((c) => {
            const b = batches.find((item) => item.id === c.batchId);
            return (
              <option key={c.id} value={c.id}>
                {b?.code ?? ''} — {c.title}
              </option>
            );
          })}
        </select>
        <span className="text-xs text-[#737B75] font-mono-tabular">
          {visibleLessons.length} lesson(s)
        </span>
      </div>

      {lessonsQ.isLoading && <QuerySkeleton text="جارٍ تحميل الدروس…" />}
      {lessonsQ.error && (
        <QueryError error={lessonsQ.error} onRetry={() => void lessonsQ.refetch()} />
      )}

      <div className="space-y-5">
        {visibleLessons.map((lesson) => {
          const course = courses.find((c) => c.id === lesson.courseId);
          const batch = batches.find((b) => b.id === course?.batchId);

          return (
            <Card key={lesson.id}>
              <CardHeader
                title={`Lesson ${lesson.orderIndex}: ${lesson.title}`}
                subtitle={`${batch?.code ?? ''} · ${course?.title ?? ''} · Portion: ${lesson.assignedPortion}`}
                action={
                  <span dir="rtl" lang="ar" className="font-arabic text-base text-[#173D35]">
                    {lesson.arabicTitle}
                  </span>
                }
              />

              <div className="mt-4 space-y-4">
                {lesson.materials.map((mat) => {
                  if (mat.type === 'arabic_text' && mat.arabicContent) {
                    return (
                      <ArabicTextBlock
                        key={mat.id}
                        title={mat.title}
                        sourceLabel={mat.pageReference ?? undefined}
                        text={mat.arabicContent ?? ''}
                        size="sm"
                      />
                    );
                  }
                  if (mat.type === 'metn_audio' || mat.type === 'shaykh_audio') {
                    return (
                      <div key={mat.id} className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#173D35]">
                          {mat.type === 'metn_audio'
                            ? 'Matn Recited Audio'
                            : "Shaykh's Explanation Audio (Sharh)"}
                        </p>
                        <AudioPlayer
                          title={mat.title}
                          subtitle={mat.description ?? undefined}
                          durationSeconds={mat.durationSeconds ?? (mat.type === 'metn_audio' ? 120 : 900)}
                        />
                      </div>
                    );
                  }
                  return (
                    <div
                      key={mat.id}
                      className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {mat.type === 'book_photo' ? (
                          <ImageIcon className="w-4 h-4 text-[#173D35] shrink-0" aria-hidden="true" />
                        ) : (
                          <FileText className="w-4 h-4 text-[#173D35] shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-[#202923] truncate">{mat.title}</p>
                          {mat.description && (
                            <p className="text-[#737B75] truncate">{mat.description}</p>
                          )}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[#737B75] shrink-0">
                        {mat.fileSizeLabel ?? mat.pageReference ?? mat.type}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Lesson & Learning Material"
        description="Publish Arabic matn text, Shaykh audio explanation, or PDF reference sheet to a course."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <FieldWrapper label="Mutoon" htmlFor="mat-mutoon" required>
            <Select
              id="mat-mutoon"
              value={mutoonId}
              onChange={(e) => setMutoonId(e.target.value)}
            >
              {(mutoonQ.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Course" htmlFor="mat-course" required>
            <Select
              id="mat-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              {courses.map((c) => {
                const b = batches.find((item) => item.id === c.batchId);
                return (
                  <option key={c.id} value={c.id}>
                    {b?.code ?? ''} — {c.title}
                  </option>
                );
              })}
            </Select>
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Lesson Title" htmlFor="mat-ltitle" required>
              <Input
                id="mat-ltitle"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="e.g., Lesson 10: Guarding the Limbs"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Title" htmlFor="mat-lar">
              <Input
                id="mat-lar"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={lessonArabicTitle}
                onChange={(e) => setLessonArabicTitle(e.target.value)}
                placeholder="الدرس العاشر"
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Assigned Portion" htmlFor="mat-portion" required>
              <Input
                id="mat-portion"
                value={assignedPortion}
                onChange={(e) => setAssignedPortion(e.target.value)}
                placeholder="e.g., Principle 1–2"
              />
            </FieldWrapper>
            <FieldWrapper label="Material Type" htmlFor="mat-type" required>
              <Select
                id="mat-type"
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value as LessonMaterial['type'])}
              >
                <option value="arabic_text">Arabic Matn Text (RTL)</option>
                <option value="metn_audio">Matn Recited Audio</option>
                <option value="shaykh_audio">Shaykh Audio Explanation</option>
                <option value="pdf">Written Explanation PDF</option>
                <option value="book_photo">Printed Matn Book Photo</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Material Title" htmlFor="mat-mtitle" required>
            <Input
              id="mat-mtitle"
              value={materialTitle}
              onChange={(e) => setMaterialTitle(e.target.value)}
              placeholder="e.g., Sharh Shaykh Sa'eed Hassan — Audio 10"
            />
          </FieldWrapper>

          {materialType === 'arabic_text' ? (
            <FieldWrapper label="Arabic Text Content" htmlFor="mat-arabic">
              <Textarea
                id="mat-arabic"
                dir="rtl"
                lang="ar"
                rows={3}
                className="font-arabic text-base"
                value={arabicContent}
                onChange={(e) => setArabicContent(e.target.value)}
                placeholder="أدخل النص العربي المشكول..."
              />
            </FieldWrapper>
          ) : (
            <FieldWrapper label="Description / Reference" htmlFor="mat-desc">
              <Input
                id="mat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Shaykh Salih Al-Fawzan Sharh, Pages 14–19"
              />
            </FieldWrapper>
          )}

          <FieldWrapper label="Page / Edition Reference (Optional)" htmlFor="mat-ref">
            <Input
              id="mat-ref"
              value={pageReference}
              onChange={(e) => setPageReference(e.target.value)}
              placeholder="e.g., Mutoon Talibul Ilm Level 1, p. 22"
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              {submitting ? 'Saving…' : 'Save Learning Material'}
            </Button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
