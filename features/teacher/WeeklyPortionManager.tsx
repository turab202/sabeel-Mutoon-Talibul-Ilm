'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Headphones,
  Image as ImageIcon,
  Plus,
  Upload,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { WeeklyPortionPackCard } from '@/components/shared/WeeklyPortionPackCard';

export function WeeklyPortionManager({ mode }: { mode: 'teacher' | 'admin' }) {
  const {
    activeTeacher,
    batches,
    courses,
    mutoon,
    weeklyPortions,
    pushWeeklyPortionMock,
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

  const defaultBatch = scopedBatches[0] ?? batches[0];
  const [formBatchId, setFormBatchId] = useState<string>(defaultBatch?.id ?? 'batch-04');
  const batchCourses = useMemo(
    () => courses.filter((c) => c.batchId === formBatchId),
    [courses, formBatchId]
  );
  const [formCourseId, setFormCourseId] = useState<string>(
    batchCourses[0]?.id ?? courses[0]?.id ?? ''
  );
  const [weekNumber, setWeekNumber] = useState('4');
  const [title, setTitle] = useState('');
  const [portionLabel, setPortionLabel] = useState('');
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
  const [explanationNotes, setExplanationNotes] = useState('');
  const [bookPageRef, setBookPageRef] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const expAudioInputRef = useRef<HTMLInputElement | null>(null);

  const visiblePacks = useMemo(() => {
    return weeklyPortions
      .filter((p) => {
        if (mode === 'teacher' && !activeTeacher.assignedBatchIds.includes(p.batchId)) {
          return false;
        }
        if (batchFilter !== 'all' && p.batchId !== batchFilter) return false;
        return true;
      })
      .sort((a, b) => b.weekNumber - a.weekNumber);
  }, [weeklyPortions, mode, activeTeacher.assignedBatchIds, batchFilter]);

  const handleBatchChange = (nextBatchId: string) => {
    setFormBatchId(nextBatchId);
    const matchingCourses = courses.filter((c) => c.batchId === nextBatchId);
    setFormCourseId(matchingCourses[0]?.id ?? '');
    setWeekNumber(nextBatchId === 'batch-04' ? '4' : '15');
  };

  const openModal = () => {
    const startBatch =
      batchFilter !== 'all' ? batchFilter : scopedBatches[0]?.id ?? 'batch-04';
    handleBatchChange(startBatch);
    setTitle('');
    setPortionLabel('');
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
    setExplanationNotes('');
    setBookPageRef('');
    setFormError(null);
    setModalOpen(true);
  };

  const handlePush = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !portionLabel.trim() || !audioTitle.trim() || !explanationNotes.trim()) {
      setFormError(
        'Please provide a title, portion label, audio title, and written explanation notes.'
      );
      return;
    }
    if (!photoUrl && !arabicTextSlide.trim()) {
      setFormError('Please either upload a portion photo or enter the Arabic portion text for the slide.');
      return;
    }

    const durationSec = Math.max(60, (Number(audioMinutes) || 12) * 60);
    pushWeeklyPortionMock({
      batchId: formBatchId,
      courseId: formCourseId,
      weekNumber: Number(weekNumber) || 1,
      title: title.trim(),
      portionLabel: portionLabel.trim(),
      photoUrl,
      arabicTextSlide: arabicTextSlide.trim() || portionLabel.trim(),
      audioTitle: audioTitle.trim(),
      audioUrl,
      audioDurationSeconds: durationSec,
      explanationAudioTitle: expAudioTitle.trim() || undefined,
      explanationAudioUrl: expAudioUrl,
      explanationAudioDurationSeconds: expAudioTitle.trim() ? 900 : undefined,
      explanationNotes: explanationNotes.trim(),
      bookPageReference: bookPageRef.trim() || undefined,
      authorName: mode === 'admin' ? 'Sabeelun Najaah Academic Office' : activeTeacher.fullName,
    });

    const batch = batches.find((b) => b.id === formBatchId);
    setNotice(
      `Pushed Week ${weekNumber} portion pack (photo, audio & explanation) to ${
        batch?.code ?? 'batch'
      }. Students can view it immediately in Learning Materials.`
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Weekly Study Packs · Photo / Slide, Recitation Audio &amp; Explanation
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Portion Materials (Photo, Audio &amp; Sharh)
          </h1>
          <p className="text-sm text-[#525D56]">
            Push each week&apos;s new portion photo, teacher audio recording, and explanation
            directly to a batch—replacing scattered WhatsApp group messages.
          </p>
        </div>

        <Button onClick={openModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Push Weekly Portion Pack</span>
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
          aria-label="Filter weekly portion packs by batch"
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
          {visiblePacks.length} weekly portion pack(s)
        </span>
      </div>

      {visiblePacks.length === 0 ? (
        <EmptyState
          title="No weekly portion packs published for this filter"
          description="Click Push Weekly Portion Pack above to publish the portion photo, recitation audio, and explanation for a cohort."
          action={
            <Button size="sm" onClick={openModal}>
              Push Weekly Portion Pack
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Push Weekly Portion Pack"
        description="Publish this week's new portion photo/slide, audio recording, and explanation to a batch."
      >
        <form onSubmit={handlePush} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Pack Title" htmlFor="wp-title" required>
              <Input
                id="wp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Week 4 New Portion — Types of Worship"
              />
            </FieldWrapper>
            <FieldWrapper label="Portion Label" htmlFor="wp-portion" required>
              <Input
                id="wp-portion"
                value={portionLabel}
                onChange={(e) => setPortionLabel(e.target.value)}
                placeholder="e.g., Al-Usool Ath-Thalaathah: Lines 21–32"
              />
            </FieldWrapper>
          </div>

          {/* 1. Portion Photo / Slide */}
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
              label="Arabic Matn Text (Generates Sabeelun Najaah Slide if no image uploaded)"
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

          {/* 2. Portion Audio */}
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
                    placeholder="e.g., Teacher Portion Reading — Week 4"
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

          {/* 3. Explanation */}
          <div className="rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#173D35]">3. Explanation of the Shaykh (Sharh)</p>
              <div>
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
              </div>
            </div>

            {expAudioFileName && (
              <p className="text-xs text-[#1E6B4B]">Attached explanation audio: {expAudioFileName}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldWrapper label="Explanation Audio Title (Optional)" htmlFor="wp-eatitle">
                <Input
                  id="wp-eatitle"
                  value={expAudioTitle}
                  onChange={(e) => setExpAudioTitle(e.target.value)}
                  placeholder="e.g., Shaykh Sa'eed Hassan — Sharh Lesson 4"
                />
              </FieldWrapper>
              <FieldWrapper label="Book / Page Reference" htmlFor="wp-pageref">
                <Input
                  id="wp-pageref"
                  value={bookPageRef}
                  onChange={(e) => setBookPageRef(e.target.value)}
                  placeholder="e.g., Shaykh Al-Fawzan Sharh, pp. 29–34"
                />
              </FieldWrapper>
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
