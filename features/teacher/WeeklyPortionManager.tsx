'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Headphones,
  Image as ImageIcon,
  Plus,
  Upload,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { AssignmentCategory } from '@/types/domain';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { WeeklyPortionPackCard } from '@/components/shared/WeeklyPortionPackCard';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherWeeklyPortions } from '@/hooks/teacher/useTeacherWeeklyPortions';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { getUser } from '@/lib/auth-store';
import type { ApiWeeklyPortionRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode inner component ────────────────────────────────────────────────
function RealWeeklyPortionManager({ mode }: { mode: 'teacher' | 'admin' }) {
  const queryClient = useQueryClient();
  const portionsQuery = useTeacherWeeklyPortions();
  const batchesQuery = useTeacherBatches();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formBatchId, setFormBatchId] = useState<string>('');
  const [formCourseId, setFormCourseId] = useState<string>('');
  const [formMutoonId, setFormMutoonId] = useState<string>('');
  const [formCategory, setFormCategory] = useState<'daily_thathbeet' | 'new_memorization' | 'weekly_thathbeet'>('new_memorization');
  const [formTitle, setFormTitle] = useState('');
  const [formPortion, setFormPortion] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formWeekNumber, setFormWeekNumber] = useState('1');
  const [arabicTextSlide, setArabicTextSlide] = useState('');
  const [audioTitle, setAudioTitle] = useState('');
  const [audioMinutes, setAudioMinutes] = useState('15');
  const [explanationNotes, setExplanationNotes] = useState('');

  const apiBatches = batchesQuery.data ?? [];
  const portions = portionsQuery.data ?? [];

  const visiblePortions = useMemo(() => {
    if (batchFilter === 'all') return portions;
    return portions.filter((p) => p.batchId === batchFilter);
  }, [portions, batchFilter]);

  const openModal = () => {
    const batch = apiBatches[0];
    setFormBatchId(batch?.id ?? '');
    setFormCourseId('');
    setFormMutoonId(batch?.currentMutoonId ?? '');
    setFormCategory('new_memorization');
    setFormTitle(''); setFormPortion(''); setFormDueDate(''); setFormWeekNumber('1');
    setArabicTextSlide(''); setAudioTitle(''); setAudioMinutes('15'); setExplanationNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formPortion.trim() || !formDueDate.trim()) {
      setFormError('Please fill in assignment title, portion label, and due date.');
      return;
    }
    if (!audioTitle.trim() || !explanationNotes.trim()) {
      setFormError('Please provide a Matn audio title and written explanation notes.');
      return;
    }
    if (!arabicTextSlide.trim()) {
      setFormError('Please enter the Arabic portion text for the slide.');
      return;
    }
    setSubmitting(true); setFormError(null);
    try {
      const authUser = getUser();
      await apiFetch('/api/teacher/weekly-portions', {
        method: 'POST',
        body: {
          batchId: formBatchId,
          courseId: formCourseId || formBatchId,
          mutoonId: formMutoonId || undefined,
          weekNumber: Number(formWeekNumber) || 1,
          title: formTitle.trim(),
          portionLabel: formPortion.trim(),
          publishedAt: new Date().toISOString().split('T')[0],
          teacherName: authUser?.fullName ?? 'Teacher',
          arabicTextSlide: arabicTextSlide.trim(),
          audioTitle: audioTitle.trim(),
          audioDurationSeconds: Math.max(60, (Number(audioMinutes) || 15) * 60),
          explanationNotes: explanationNotes.trim(),
          dueDate: formDueDate.trim(),
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      const batch = apiBatches.find((b) => b.id === formBatchId);
      setNotice(`Week ${formWeekNumber} ${formCategory} portion published to ${batch?.code ?? 'batch'}.`);
      setModalOpen(false);
    } catch (err: unknown) {
      if (err instanceof ApiClientError && err.status === 403) {
        setFormError('Weekly Thathbeet is not active for this batch.');
      } else if (err instanceof ApiClientError && err.status === 409) {
        setFormError('A duplicate portion already exists for this batch and week.');
      } else {
        setFormError(err instanceof Error ? err.message : 'Failed to publish portion.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQuery.isLoading || portionsQuery.isLoading) return <QuerySkeleton text="Loading weekly portions…" />;
  if (batchesQuery.error) return <QueryError error={batchesQuery.error} onRetry={() => { void batchesQuery.refetch(); }} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Weekly Planning · Assignments, Materials &amp; Audio</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Portions</h1>
          <p className="text-sm text-[#525D56]">Prepare and publish each week&apos;s learning portions for your batches.</p>
        </div>
        <Button onClick={openModal}><Plus className="w-4 h-4" aria-hidden="true" /><span>Publish Weekly Portion</span></Button>
      </div>

      {notice && (<div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3"><CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{notice}</span></div>)}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter weekly portions by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]">
          <option value="all">{mode === 'teacher' ? 'All Assigned Batches' : 'All Batches'}</option>
          {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.name}</option>))}
        </select>
        <span className="text-xs text-[#737B75] font-mono-tabular">{visiblePortions.length} published portion{visiblePortions.length !== 1 ? 's' : ''}</span>
      </div>

      {visiblePortions.length === 0 ? (
        <EmptyState title="No weekly portions published yet" description="Click Publish Weekly Portion to prepare and push this week's assignment, Arabic text, audio, and explanation to your batch." action={<Button size="sm" onClick={openModal}>Publish Weekly Portion</Button>} />
      ) : (
        <div className="space-y-5">
          {visiblePortions.map((pack: ApiWeeklyPortionRow) => {
            const batch = apiBatches.find((b) => b.id === pack.batchId);
            return (
              <div key={pack.id} className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#737B75]">{batch?.code ?? pack.batchId} · Week {pack.weekNumber}</p>
                    <h3 className="font-semibold text-[#202923] mt-0.5">{pack.title}</h3>
                    <p className="text-sm text-[#525D56] mt-0.5">{pack.portionLabel}</p>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#737B75] shrink-0">{pack.publishedAt}</span>
                </div>
                {pack.arabicTextSlide && (
                  <p dir="rtl" lang="ar" className="font-arabic text-base leading-relaxed text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
                    {pack.arabicTextSlide}
                  </p>
                )}
                <p className="text-xs text-[#525D56]">🎵 {pack.audioTitle} · {Math.round(pack.audioDurationSeconds / 60)} min</p>
                {pack.explanationNotes && (<p className="text-xs text-[#525D56] leading-relaxed">{pack.explanationNotes.slice(0, 120)}{pack.explanationNotes.length > 120 ? '…' : ''}</p>)}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Weekly Portion" description="Define the assignment category and schedule, then attach the Arabic text, recitation audio, and explanation.">
        <form onSubmit={(e) => { void handlePublish(e); }} className="space-y-4">
          {formError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span></div>)}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Target Batch" htmlFor="rwp-batch" required>
              <Select id="rwp-batch" value={formBatchId} onChange={(e) => { setFormBatchId(e.target.value); const b = apiBatches.find((item) => item.id === e.target.value); if (b) setFormMutoonId(b.currentMutoonId ?? ''); }}>
                {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.level}</option>))}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Week #" htmlFor="rwp-week" required>
              <Input id="rwp-week" type="number" min={1} value={formWeekNumber} onChange={(e) => setFormWeekNumber(e.target.value)} />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Assignment Category" htmlFor="rwp-category" required>
            <Select id="rwp-category" value={formCategory} onChange={(e) => setFormCategory(e.target.value as 'daily_thathbeet' | 'new_memorization' | 'weekly_thathbeet')}>
              <option value="daily_thathbeet">Daily Thathbeet</option>
              <option value="new_memorization">New Memorization</option>
              <option value="weekly_thathbeet">Weekly Thathbeet</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Assignment Title" htmlFor="rwp-title" required>
            <Input id="rwp-title" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g., New Memorization — Hadith 19 & 20" />
          </FieldWrapper>
          <FieldWrapper label="Portion Label" htmlFor="rwp-portion" required>
            <Input id="rwp-portion" value={formPortion} onChange={(e) => setFormPortion(e.target.value)} placeholder="e.g., Al-Arba'een: Hadith 19–20" />
          </FieldWrapper>
          <FieldWrapper label="Due Date & Time" htmlFor="rwp-due" required>
            <Input id="rwp-due" value={formDueDate} onChange={(e) => setFormDueDate(e.target.value)} placeholder="YYYY-MM-DD HH:mm" />
          </FieldWrapper>
          <FieldWrapper label="Arabic Matn Text" htmlFor="rwp-arabic" required>
            <Textarea id="rwp-arabic" dir="rtl" lang="ar" rows={3} className="font-arabic text-base" value={arabicTextSlide} onChange={(e) => setArabicTextSlide(e.target.value)} placeholder="أدخل نص المتن الجديد مع التشكيل..." />
          </FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Audio Title" htmlFor="rwp-atitle" required>
              <Input id="rwp-atitle" value={audioTitle} onChange={(e) => setAudioTitle(e.target.value)} placeholder="e.g., Matn Portion Reading — Week 4" />
            </FieldWrapper>
            <FieldWrapper label="Duration (min)" htmlFor="rwp-amin">
              <Input id="rwp-amin" type="number" min={1} value={audioMinutes} onChange={(e) => setAudioMinutes(e.target.value)} />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Explanation Notes" htmlFor="rwp-notes" required>
            <Textarea id="rwp-notes" rows={3} value={explanationNotes} onChange={(e) => setExplanationNotes(e.target.value)} placeholder="Written explanation, commentary, and study notes for students..." />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={submitting}>{submitting ? 'Publishing…' : 'Publish Weekly Portion'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function WeeklyPortionManager({ mode }: { mode: 'teacher' | 'admin' }) {
  if (!isMock && mode === 'teacher') return <RealWeeklyPortionManager mode={mode} />;
  return <MockWeeklyPortionManager mode={mode} />;
}
/**
 * Weekly Portions — unified workspace for publishing weekly learning portions and assignments.
 *
 * Assignment Management has been merged here. Teachers now have one destination to:
 *  1. Define the assignment (category, title, portion label, due date, week)
 *  2. Attach the learning materials (Arabic text/photo, recitation audio, Shaykh explanation)
 *
 * On submit, both createAssignmentMock and pushWeeklyPortionMock are called so that
 * students see both the assignment in their workspace and the material in Learning Materials.
 */
function MockWeeklyPortionManager({ mode }: { mode: 'teacher' | 'admin' }) {
  const {
    activeTeacher,
    batches,
    courses,
    mutoon,
    weeklyPortions,
    pushWeeklyPortionMock,
    createAssignmentMock,
  } = useSabeel();

  const scopedBatches = useMemo(
    () =>
      mode === 'teacher'
        ? batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id))
        : batches,
    [mode, batches, activeTeacher.assignedBatchIds]
  );

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // ── Form state ──────────────────────────────────────────────────────────────
  const defaultBatch = scopedBatches[0] ?? batches[0];

  const [formBatchId, setFormBatchId] = useState<string>(defaultBatch?.id ?? 'batch-04');
  const batchCourses = useMemo(
    () => courses.filter((c) => c.batchId === formBatchId),
    [courses, formBatchId]
  );
  const [formCourseId, setFormCourseId] = useState<string>(
    batchCourses[0]?.id ?? courses[0]?.id ?? ''
  );
  const [formCategory, setFormCategory] = useState<AssignmentCategory>('new_memorization');
  const [formMutoonId, setFormMutoonId] = useState<string>(
    defaultBatch?.currentMutoonId ?? mutoon[0]?.id ?? ''
  );

  // Assignment scheduling fields
  const [formTitle, setFormTitle] = useState('');
  const [formPortion, setFormPortion] = useState('');
  const [formDueDate, setFormDueDate] = useState('2026-12-13 23:59');
  const [weekNumber, setWeekNumber] = useState('4');

  // Material fields
  const [arabicTextSlide, setArabicTextSlide] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [photoFileName, setPhotoFileName] = useState<string | null>(null);
  const [audioTitle, setAudioTitle] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [audioFileName, setAudioFileName] = useState<string | null>(null);
  const [audioMinutes, setAudioMinutes] = useState('15');
  const [expAudioTitle, setExpAudioTitle] = useState('');
  const [expAudioUrl, setExpAudioUrl] = useState<string | undefined>(undefined);
  const [expAudioFileName, setExpAudioFileName] = useState<string | null>(null);
  const [expSource, setExpSource] = useState<'audio' | 'youtube'>('audio');
  const [expYoutubeUrl, setExpYoutubeUrl] = useState('');
  const [explanationNotes, setExplanationNotes] = useState('');
  const [bookPageRef, setBookPageRef] = useState('');
  const [bookPdfUrl, setBookPdfUrl] = useState<string | undefined>(undefined);
  const [bookPdfFileName, setBookPdfFileName] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const expAudioInputRef = useRef<HTMLInputElement | null>(null);
  const bookPdfInputRef = useRef<HTMLInputElement | null>(null);

  // ── Derived state ────────────────────────────────────────────────────────────
  const selectedBatch = useMemo(
    () => scopedBatches.find((b) => b.id === formBatchId) ?? scopedBatches[0],
    [scopedBatches, formBatchId]
  );

  const isWeeklyEligible = Boolean(
    selectedBatch?.weeklyThathbeetEnabled && (selectedBatch?.completedMutoonIds?.length ?? 0) > 0
  );

  const availableMutoon = useMemo(() => {
    if (!selectedBatch) return mutoon;
    if (formCategory === 'weekly_thathbeet') {
      return mutoon.filter((m) => selectedBatch.completedMutoonIds.includes(m.id));
    }
    return mutoon;
  }, [mutoon, selectedBatch, formCategory]);

  const visiblePacks = useMemo(() => {
    return weeklyPortions
      .filter((p) => {
        if (mode === 'teacher' && !activeTeacher.assignedBatchIds.includes(p.batchId)) return false;
        if (batchFilter !== 'all' && p.batchId !== batchFilter) return false;
        return true;
      })
      .sort((a, b) => b.weekNumber - a.weekNumber);
  }, [weeklyPortions, mode, activeTeacher.assignedBatchIds, batchFilter]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleBatchChange = (nextBatchId: string) => {
    setFormBatchId(nextBatchId);
    const matchingCourses = courses.filter((c) => c.batchId === nextBatchId);
    setFormCourseId(matchingCourses[0]?.id ?? '');
    const nextBatch = scopedBatches.find((b) => b.id === nextBatchId);
    setWeekNumber(nextBatchId === 'batch-04' ? '4' : '15');
    if (nextBatch) setFormMutoonId(nextBatch.currentMutoonId);
    // Reset weekly thathbeet if batch not eligible
    const nextEligible = Boolean(
      nextBatch?.weeklyThathbeetEnabled && (nextBatch?.completedMutoonIds?.length ?? 0) > 0
    );
    if (!nextEligible && formCategory === 'weekly_thathbeet') {
      setFormCategory('new_memorization');
    }
  };

  const handleCategoryChange = (nextCat: AssignmentCategory) => {
    setFormCategory(nextCat);
    if (!selectedBatch) return;
    if (nextCat === 'weekly_thathbeet') {
      const firstCompleted = selectedBatch.completedMutoonIds[0];
      if (firstCompleted) setFormMutoonId(firstCompleted);
    } else {
      setFormMutoonId(selectedBatch.currentMutoonId);
    }
  };

  const openModal = () => {
    const startBatch = batchFilter !== 'all' ? batchFilter : scopedBatches[0]?.id ?? 'batch-04';
    handleBatchChange(startBatch);
    setFormCategory('new_memorization');
    setFormTitle('');
    setFormPortion('');
    setFormDueDate('2026-12-13 23:59');
    setArabicTextSlide('');
    setPhotoUrl(undefined);
    setPhotoFileName(null);
    setAudioTitle('');
    setAudioUrl(undefined);
    setAudioFileName(null);
    setAudioMinutes('15');
    setExpAudioTitle('');
    setExpAudioUrl(undefined);
    setExpAudioFileName(null);
    setExpSource('audio');
    setExpYoutubeUrl('');
    setExplanationNotes('');
    setBookPageRef('');
    setBookPdfUrl(undefined);
    setBookPdfFileName(null);
    setFormError(null);
    setModalOpen(true);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitle.trim() || !formPortion.trim() || !formDueDate.trim()) {
      setFormError('Please fill in assignment title, portion label, and due date.');
      return;
    }
    if (!audioTitle.trim() || !explanationNotes.trim()) {
      setFormError('Please provide a Matn audio title and written explanation notes.');
      return;
    }
    if (!photoUrl && !arabicTextSlide.trim()) {
      setFormError(
        'Please either upload a portion photo or enter the Arabic portion text for the slide.'
      );
      return;
    }
    if (formCategory === 'weekly_thathbeet' && !isWeeklyEligible) {
      setFormError(
        'Weekly Thathbeet cannot be assigned to a batch that has not completed a prior Mutoon text.'
      );
      return;
    }

    // Validate YouTube URL if provided
    let resolvedExpAudioUrl = expAudioUrl;
    let resolvedExpAudioTitle = expAudioTitle.trim() || undefined;
    if (expSource === 'youtube') {
      if (!expYoutubeUrl.trim()) {
        setFormError('Please enter a YouTube link or switch to audio upload.');
        return;
      }
      const ytPattern = /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/;
      if (!ytPattern.test(expYoutubeUrl.trim())) {
        setFormError('Please enter a valid YouTube link (e.g. https://youtube.com/watch?v=...).');
        return;
      }
      resolvedExpAudioUrl = expYoutubeUrl.trim();
      resolvedExpAudioTitle = expAudioTitle.trim() || 'Shaykh Explanation (YouTube)';
    }

    // 1. Create the assignment record (students see this in their memorization workspace)
    createAssignmentMock({
      batchId: formBatchId,
      mutoonId: formMutoonId,
      category: formCategory,
      title: formTitle.trim(),
      portionLabel: formPortion.trim(),
      arabicExcerpt: arabicTextSlide.trim() || formPortion.trim(),
      dueDate: formDueDate.trim(),
      weekNumber: Number(weekNumber) || 1,
    });

    // 2. Push the weekly portion pack (students see this in Learning Materials)
    const durationSec = Math.max(60, (Number(audioMinutes) || 15) * 60);
    pushWeeklyPortionMock({
      batchId: formBatchId,
      courseId: formCourseId,
      weekNumber: Number(weekNumber) || 1,
      title: formTitle.trim(),
      portionLabel: formPortion.trim(),
      photoUrl,
      arabicTextSlide: arabicTextSlide.trim() || formPortion.trim(),
      audioTitle: audioTitle.trim(),
      audioUrl,
      audioDurationSeconds: durationSec,
      explanationAudioTitle: resolvedExpAudioTitle,
      explanationAudioUrl: resolvedExpAudioUrl,
      explanationAudioDurationSeconds: (expSource === 'audio' && expAudioTitle.trim()) ? 900 : undefined,
      explanationNotes: explanationNotes.trim(),
      bookPageReference: (bookPdfUrl ?? bookPageRef.trim()) || undefined,
      authorName: mode === 'admin' ? 'Sabeelun Najaah Academic Office' : activeTeacher.fullName,
    });

    const batch = batches.find((b) => b.id === formBatchId);
    setNotice(
      `Week ${weekNumber} ${formCategory === 'new_memorization' ? 'New Memorization' : formCategory === 'daily_thathbeet' ? 'Daily Thathbeet' : 'Weekly Thathbeet'} portion published to ${batch?.code ?? 'batch'}. Students can access the assignment and learning materials immediately.`
    );
    setModalOpen(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Weekly Planning · Assignments, Materials &amp; Audio
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Portions
          </h1>
          <p className="text-sm text-[#525D56]">
            Prepare and publish each week&apos;s learning portions for your batches — define the
            assignment category and due date, then attach the Arabic text, recitation audio, and
            Shaykh explanation all in one place.
          </p>
        </div>
        <Button onClick={openModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Publish Weekly Portion</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Batch filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          aria-label="Filter weekly portions by batch"
          className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
        >
          <option value="all">
            {mode === 'teacher' ? 'All Assigned Batches' : 'All Batches'}
          </option>
          {scopedBatches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#737B75] font-mono-tabular">
          {visiblePacks.length} published portion{visiblePacks.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Published portions list */}
      {visiblePacks.length === 0 ? (
        <EmptyState
          title="No weekly portions published yet"
          description="Click Publish Weekly Portion to prepare and push this week's assignment, Arabic text, audio, and explanation to your batch."
          action={
            <Button size="sm" onClick={openModal}>
              Publish Weekly Portion
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {visiblePacks.map((pack) => {
            const batch = batches.find((b) => b.id === pack.batchId);
            const matn = mutoon.find((m) => m.id === pack.mutoonId);
            return (
              <WeeklyPortionPackCard
                key={pack.id}
                pack={pack}
                batchCode={batch?.code}
                matn={matn}
              />
            );
          })}
        </div>
      )}

      {/* Unified publish modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Publish Weekly Portion"
        description="Define the assignment category and schedule, then attach the Arabic text, recitation audio, and Shaykh explanation."
      >
        <form onSubmit={handlePublish} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* ── Assignment fields ── */}
          <div className="rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-4">
            <p className="text-xs font-semibold text-[#173D35] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Assignment Details</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FieldWrapper label="Target Batch" htmlFor="wp-batch" required>
                <Select
                  id="wp-batch"
                  value={formBatchId}
                  onChange={(e) => handleBatchChange(e.target.value)}
                >
                  {scopedBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.level}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>

              <FieldWrapper label="Course" htmlFor="wp-course">
                <Select
                  id="wp-course"
                  value={formCourseId}
                  onChange={(e) => setFormCourseId(e.target.value)}
                >
                  {batchCourses.length === 0 ? (
                    <option value="">Active Batch Book</option>
                  ) : (
                    batchCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))
                  )}
                </Select>
              </FieldWrapper>

              <FieldWrapper label="Week #" htmlFor="wp-week" required>
                <Input
                  id="wp-week"
                  type="number"
                  min={1}
                  value={weekNumber}
                  onChange={(e) => setWeekNumber(e.target.value)}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper label="Assignment Category" htmlFor="wp-category" required>
              <Select
                id="wp-category"
                value={formCategory}
                onChange={(e) => handleCategoryChange(e.target.value as AssignmentCategory)}
              >
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet" disabled={!isWeeklyEligible}>
                  Weekly Thathbeet{!isWeeklyEligible ? ' (Requires Completed Matn)' : ''}
                </option>
              </Select>
            </FieldWrapper>

            {!isWeeklyEligible && selectedBatch && (
              <p className="text-xs text-[#525D56] bg-[#FFFFFF] border border-[#E7E9E3] rounded-lg px-3 py-2">
                Weekly Thathbeet is not yet active for{' '}
                <strong className="text-[#202923]">{selectedBatch.code}</strong> — this batch
                has not completed a prior Mutoon text.
              </p>
            )}

            <FieldWrapper label="Mutoon Text" htmlFor="wp-mutoon" required>
              <Select
                id="wp-mutoon"
                value={formMutoonId}
                onChange={(e) => setFormMutoonId(e.target.value)}
              >
                {availableMutoon.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.arabicTitle})
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Assignment Title" htmlFor="wp-title" required>
              <Input
                id="wp-title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., New Memorization — Hadith 19 & 20"
              />
            </FieldWrapper>

            <FieldWrapper label="Portion Label" htmlFor="wp-portion" required>
              <Input
                id="wp-portion"
                value={formPortion}
                onChange={(e) => setFormPortion(e.target.value)}
                placeholder="e.g., Al-Arba'een: Hadith 19–20"
              />
            </FieldWrapper>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldWrapper
                label="Due Date & Time"
                htmlFor="wp-due"
                hint={selectedBatch?.timeZone}
                required
              >
                <Input
                  id="wp-due"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  placeholder="YYYY-MM-DD HH:mm"
                />
              </FieldWrapper>
            </div>
          </div>

          {/* ── 1. Portion Photo / Arabic Slide ── */}
          <div className="rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#173D35] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1. Portion Photo or Arabic Slide</span>
              </p>
              <div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setPhotoFileName(file.name);
                    setPhotoUrl(URL.createObjectURL(file));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{photoFileName ? 'Change Photo' : 'Upload Portion Photo'}</span>
                </Button>
              </div>
            </div>

            {photoFileName && (
              <p className="text-xs text-[#1E6B4B]">Attached image: {photoFileName}</p>
            )}

            <FieldWrapper
              label="Arabic Matn Text (generates a slide if no image uploaded)"
              htmlFor="wp-arabic"
            >
              <Textarea
                id="wp-arabic"
                dir="rtl"
                lang="ar"
                rows={3}
                className="font-arabic text-base"
                value={arabicTextSlide}
                onChange={(e) => setArabicTextSlide(e.target.value)}
                placeholder="أدخل نص المتن الجديد مع التشكيل..."
              />
            </FieldWrapper>
          </div>

          {/* ── 2. Matn Recited Audio ── */}
          <div className="rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#173D35] flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2. Matn Recited Audio</span>
              </p>
              <div>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setAudioFileName(file.name);
                    setAudioUrl(URL.createObjectURL(file));
                    if (!audioTitle.trim()) setAudioTitle(file.name.replace(/\.[^.]+$/, ''));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => audioInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{audioFileName ? 'Change Audio' : 'Upload Audio File'}</span>
                </Button>
              </div>
            </div>

            {audioFileName && (
              <p className="text-xs text-[#1E6B4B]">Attached audio: {audioFileName}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <FieldWrapper label="Audio Title" htmlFor="wp-atitle" required>
                  <Input
                    id="wp-atitle"
                    value={audioTitle}
                    onChange={(e) => setAudioTitle(e.target.value)}
                    placeholder="e.g., Matn Portion Reading — Week 4"
                  />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Duration (min)" htmlFor="wp-amin">
                <Input
                  id="wp-amin"
                  type="number"
                  min={1}
                  value={audioMinutes}
                  onChange={(e) => setAudioMinutes(e.target.value)}
                />
              </FieldWrapper>
            </div>
          </div>

          {/* ── 3. Explanation (Sharh) ── */}
          <div className="rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#173D35]">3. Explanation of the Shaykh (Sharh)</p>
              {/* Audio / YouTube toggle */}
              <div className="flex items-center gap-1 p-0.5 bg-[#FFFFFF] rounded-lg border border-[#E7E9E3]">
                {(['audio', 'youtube'] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setExpSource(src)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      expSource === src
                        ? 'bg-[#173D35] text-[#FFFFFF]'
                        : 'text-[#525D56] hover:text-[#202923]'
                    }`}
                  >
                    {src === 'audio' ? 'Upload Audio' : 'YouTube Link'}
                  </button>
                ))}
              </div>
            </div>

            {expSource === 'audio' ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={expAudioInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setExpAudioFileName(file.name);
                      setExpAudioUrl(URL.createObjectURL(file));
                      if (!expAudioTitle.trim())
                        setExpAudioTitle(file.name.replace(/\.[^.]+$/, ''));
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => expAudioInputRef.current?.click()}
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {expAudioFileName ? 'Change Sharh Audio' : 'Upload Sharh Audio (Optional)'}
                    </span>
                  </Button>
                  {expAudioFileName && (
                    <p className="text-xs text-[#1E6B4B]">Attached: {expAudioFileName}</p>
                  )}
                </div>
              </>
            ) : (
              <FieldWrapper
                label="YouTube Link"
                htmlFor="wp-youtube"
                hint="Paste the full YouTube URL for the Shaykh's lesson video"
              >
                <Input
                  id="wp-youtube"
                  type="url"
                  value={expYoutubeUrl}
                  onChange={(e) => setExpYoutubeUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </FieldWrapper>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldWrapper label="Explanation Title (displayed to students)" htmlFor="wp-eatitle2">
                <Input
                  id="wp-eatitle2"
                  value={expAudioTitle}
                  onChange={(e) => setExpAudioTitle(e.target.value)}
                  placeholder={
                    expSource === 'youtube'
                      ? "e.g., Shaykh Sa'eed Hassan — Lesson 4 (YouTube)"
                      : "e.g., Shaykh Sa'eed Hassan — Sharh Lesson 4"
                  }
                />
              </FieldWrapper>

              {/* PDF upload for book pages */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#202923]">
                  Book Pages (PDF) <span className="text-[#737B75] font-normal">— Optional</span>
                </label>
                <input
                  ref={bookPdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setBookPdfFileName(file.name);
                    setBookPdfUrl(URL.createObjectURL(file));
                    if (!bookPageRef.trim())
                      setBookPageRef(file.name.replace(/\.[^.]+$/, ''));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full justify-center"
                  onClick={() => bookPdfInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bookPdfFileName ? 'Change PDF' : 'Upload Book Pages (PDF)'}</span>
                </Button>
                {bookPdfFileName && (
                  <p className="text-xs text-[#1E6B4B] truncate">📄 {bookPdfFileName}</p>
                )}
                {!bookPdfFileName && (
                  <Input
                    value={bookPageRef}
                    onChange={(e) => setBookPageRef(e.target.value)}
                    placeholder="Or enter reference text, e.g. pp. 29–34"
                    className="text-xs"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldWrapper label="Explanation Title (displayed to students)" htmlFor="wp-eatitle2">
                <Input
                  id="wp-eatitle2"
                  value={expAudioTitle}
                  onChange={(e) => setExpAudioTitle(e.target.value)}
                  placeholder={
                    expSource === 'youtube'
                      ? "e.g., Shaykh Sa'eed Hassan — Lesson 4 (YouTube)"
                      : "e.g., Shaykh Sa'eed Hassan — Sharh Lesson 4"
                  }
                />
              </FieldWrapper>

              {/* PDF upload for book pages */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#202923]">
                  Book Pages (PDF) <span className="text-[#737B75] font-normal">— Optional</span>
                </label>
                <input
                  ref={bookPdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setBookPdfFileName(file.name);
                    setBookPdfUrl(URL.createObjectURL(file));
                    if (!bookPageRef.trim())
                      setBookPageRef(file.name.replace(/\.[^.]+$/, ''));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full justify-center"
                  onClick={() => bookPdfInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bookPdfFileName ? 'Change PDF' : 'Upload Book Pages (PDF)'}</span>
                </Button>
                {bookPdfFileName && (
                  <p className="text-xs text-[#1E6B4B] truncate">📄 {bookPdfFileName}</p>
                )}
                {!bookPdfFileName && (
                  <Input
                    value={bookPageRef}
                    onChange={(e) => setBookPageRef(e.target.value)}
                    placeholder="Or enter reference text, e.g. pp. 29–34"
                    className="text-xs"
                  />
                )}
              </div>
            </div>

            <FieldWrapper label="Written Explanation Notes" htmlFor="wp-notes" required>
              <Textarea
                id="wp-notes"
                rows={3}
                value={explanationNotes}
                onChange={(e) => setExplanationNotes(e.target.value)}
                placeholder="Summarize key meanings, proofs, and vowel pronunciation notes for this portion..."
              />
            </FieldWrapper>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Publish to Batch Students
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
