'use client';

import React, { useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Plus } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { useAdminCourses } from '@/hooks/admin/useAdminCourses';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminTeachers } from '@/hooks/admin/useAdminTeachers';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminCoursesPage() {
  const coursesQ = useAdminCourses();
  const batchesQ = useAdminBatches();
  const teachersQ = useAdminTeachers();
  const mutoonQ = useAdminMutoon();
  const queryClient = useQueryClient();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [batchId, setBatchId] = useState('');
  const [mutoonId, setMutoonId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [title, setTitle] = useState('');
  const [arabicTitle, setArabicTitle] = useState('');

  if (
    coursesQ.isLoading ||
    batchesQ.isLoading ||
    teachersQ.isLoading ||
    mutoonQ.isLoading
  ) {
    return <QuerySkeleton text="Loading courses…" />;
  }
  if (coursesQ.error) {
    return <QueryError error={coursesQ.error} onRetry={() => void coursesQ.refetch()} />;
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }
  if (teachersQ.error) {
    return <QueryError error={teachersQ.error} onRetry={() => void teachersQ.refetch()} />;
  }
  if (mutoonQ.error) {
    return <QueryError error={mutoonQ.error} onRetry={() => void mutoonQ.refetch()} />;
  }

  const courses = coursesQ.data ?? [];
  const batches = batchesQ.data ?? [];
  const teachers = teachersQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];

  const openCreateModal = () => {
    setBatchId(batches[0]?.id ?? '');
    setMutoonId(mutoon[0]?.id ?? '');
    setTeacherId(teachers[0]?.id ?? '');
    setTitle('');
    setArabicTitle('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !batchId || !mutoonId) {
      setFormError('Please specify course title, batch, and Mutoon text.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const selectedMatn = mutoon.find((m) => m.id === mutoonId);
      await apiFetch('/api/admin/courses', {
        method: 'POST',
        body: {
          batchId,
          mutoonId,
          teacherId: teacherId || undefined,
          title: title.trim(),
          arabicTitle: arabicTitle.trim() || selectedMatn?.arabicTitle || title.trim(),
          status: 'active',
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      setNotice(`Added course "${title.trim()}" to batch curriculum.`);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create course.');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleCourses =
    batchFilter === 'all' ? courses : courses.filter((c) => c.batchId === batchFilter);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Batch Curricula · {courses.length} Configured Courses
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Course Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Map Mutoon texts and assigned teachers to each batch independently so cohorts progress
            at their own pace and curriculum sequence.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Course</span>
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
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          aria-label="Filter courses by batch"
          className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
        >
          <option value="all">All Batches ({courses.length})</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {visibleCourses.length} course(s) shown
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleCourses.map((course) => {
          const batch = batches.find((b) => b.id === course.batchId);
          const matn = mutoon.find((m) => m.id === course.mutoonId);
          const teacher = teachers.find((t) => t.id === course.teacherId);

          return (
            <Card key={course.id}>
              <CardHeader
                title={course.title}
                subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''}`}
                action={<StatusBadge status={course.status} />}
              />
              <div className="mt-4 space-y-3 text-sm">
                <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35] text-right">
                  {course.arabicTitle}
                </p>
                <div className="grid grid-cols-1 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 text-xs min-[480px]:grid-cols-3">
                  <div>
                    <p className="text-[#737B75]">Supervisor</p>
                    <p className="font-medium text-[#202923] mt-0.5 truncate">
                      {teacher?.fullName ?? 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Lessons</p>
                    <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                      {course.completedLessons} / {course.totalLessons}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Progress</p>
                    <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                      {course.progressPercent}%
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Batch Course"
        description="Assign a Mutoon book and instructor to a specific batch."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Batch &amp; Mutoon</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Target Batch" htmlFor="c-batch" required>
                <Select id="c-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
              <FieldWrapper label="Mutoon Text" htmlFor="c-matn" required>
                <Select
                  id="c-matn"
                  value={mutoonId}
                  onChange={(e) => setMutoonId(e.target.value)}
                >
                  {mutoon.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
            </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Course Details</h3>
            <FieldWrapper label="Course Title" htmlFor="c-title" required>
              <Input
                id="c-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Al-Qawaa'id Al-Arba' (Batch 08)"
              />
            </FieldWrapper>
            <FieldWrapper label="Arabic Course Title (Optional)" htmlFor="c-ar">
              <Input
                id="c-ar"
                dir="rtl"
                lang="ar"
                className="font-arabic text-base"
                value={arabicTitle}
                onChange={(e) => setArabicTitle(e.target.value)}
                placeholder="القواعد الأربع"
              />
            </FieldWrapper>
            <FieldWrapper label="Assigned Teacher" htmlFor="c-teacher">
              <Select
                id="c-teacher"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Course</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';

function MockAdminCoursesPage() {
  const { courses, batches, mutoon, teachers, createCourseMock } = useSabeel();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [batchId, setBatchId] = useState(batches[0]?.id ?? '');
  const [mutoonId, setMutoonId] = useState(mutoon[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [arabicTitle, setArabicTitle] = useState('');
  const [totalLessons, setTotalLessons] = useState('12');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    setBatchId(batches[0]?.id ?? '');
    setMutoonId(mutoon[0]?.id ?? '');
    setTeacherId(teachers[0]?.id ?? '');
    setTitle('');
    setArabicTitle('');
    setTotalLessons('12');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !batchId || !mutoonId) {
      setFormError('Please specify course title, batch, and Mutoon text.');
      return;
    }
    const selectedMatn = mutoon.find((m) => m.id === mutoonId);
    createCourseMock({
      batchId,
      title: title.trim(),
      arabicTitle: arabicTitle.trim() || selectedMatn?.arabicTitle || title.trim(),
      mutoonId,
      teacherId,
      totalLessons: Number(totalLessons) || 10,
    });
    setNotice(`Added course "${title.trim()}" to batch curriculum.`);
    setModalOpen(false);
  };

  const visibleCourses = courses.filter(
    (c) => batchFilter === 'all' || c.batchId === batchFilter
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Batch Curricula · {courses.length} Configured Courses
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Course Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Map Mutoon texts and assigned teachers to each batch independently so cohorts progress
            at their own pace and curriculum sequence.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Course</span>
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
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          aria-label="Filter courses by batch"
          className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
        >
          <option value="all">All Batches ({courses.length})</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {visibleCourses.length} course(s) shown
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleCourses.map((course) => {
          const batch = batches.find((b) => b.id === course.batchId);
          const matn = mutoon.find((m) => m.id === course.mutoonId);
          const teacher = teachers.find((t) => t.id === course.teacherId);

          return (
            <Card key={course.id}>
              <CardHeader
                title={course.title}
                subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''}`}
                action={<StatusBadge status={course.status} />}
              />
              <div className="mt-4 space-y-3 text-sm">
                <p dir="rtl" lang="ar" className="font-arabic text-lg text-[#173D35] text-right">
                  {course.arabicTitle}
                </p>

                <div className="grid grid-cols-1 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 text-xs min-[480px]:grid-cols-3">
                  <div>
                    <p className="text-[#737B75]">Supervisor</p>
                    <p className="font-medium text-[#202923] mt-0.5 truncate">
                      {teacher?.fullName ?? 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Lessons</p>
                    <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                      {course.completedLessons} / {course.totalLessons}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Progress</p>
                    <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                      {course.progressPercent}%
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Batch Course"
        description="Assign a Mutoon book and instructor to a specific batch."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Batch &amp; Mutoon</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Target Batch" htmlFor="c-batch" required>
              <Select
                id="c-batch"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Mutoon Text" htmlFor="c-matn" required>
              <Select
                id="c-matn"
                value={mutoonId}
                onChange={(e) => setMutoonId(e.target.value)}
              >
                {mutoon.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Course Details</h3>
          <FieldWrapper label="Course Title" htmlFor="c-title" required>
            <Input
              id="c-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Al-Qawaa'id Al-Arba' (Batch 08)"
            />
          </FieldWrapper>

          <FieldWrapper label="Arabic Course Title (Optional)" htmlFor="c-ar">
            <Input
              id="c-ar"
              dir="rtl"
              lang="ar"
              className="font-arabic text-base"
              value={arabicTitle}
              onChange={(e) => setArabicTitle(e.target.value)}
              placeholder="القواعد الأربع"
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Assigned Teacher" htmlFor="c-teacher">
              <Select
                id="c-teacher"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Total Planned Lessons" htmlFor="c-lessons">
              <Input
                id="c-lessons"
                type="number"
                min={1}
                value={totalLessons}
                onChange={(e) => setTotalLessons(e.target.value)}
              />
            </FieldWrapper>
          </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Course</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminCoursesPage() {
  if (!isMock) return <RealAdminCoursesPage />;
  return <MockAdminCoursesPage />;
}
