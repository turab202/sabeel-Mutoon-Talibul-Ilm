'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, Image as ImageIcon, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { packMediaUrls } from '@/lib/material-urls';
import type { MutoonBook, WeeklyPortionPack } from '@/types/domain';
import type {
  ApiBatch,
  ApiCourseRow,
  ApiMutoonRow,
  ApiWeeklyPortionRow,
  ApiAssignmentCategory,
} from '@/types/api';

// ── Upload helper ─────────────────────────────────────────────────────────────
async function uploadToStorage(
  file: File,
  context = 'general',
): Promise<{ storageKey: string; publicUrl: string }> {
  const { uploadUrl, storageKey, publicUrl } = await apiFetch<{
    uploadUrl: string;
    storageKey: string;
    publicUrl: string;
  }>('/api/files/presigned-upload', {
    method: 'POST',
    body: {
      bucket: 'learning-materials',
      fileType: file.type,
      fileSizeBytes: file.size,
      context,
    },
  });
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
  });
  if (!res.ok) throw new Error(`Storage upload failed: ${res.status}`);
  return { storageKey, publicUrl };
}

// ── Row → domain mappers (shared by teacher/admin lists and the student reader) ─
/** Map a real API row to the domain pack shape, resolving storage keys to public URLs. */
export function weeklyPortionRowToPack(row: ApiWeeklyPortionRow): WeeklyPortionPack {
  const media = packMediaUrls(row);
  return {
    id: row.id,
    batchId: row.batchId,
    courseId: row.courseId,
    mutoonId: row.mutoonId,
    weekNumber: row.weekNumber,
    title: row.title,
    portionLabel: row.portionLabel,
    publishedAt: row.publishedAt,
    teacherName: row.teacherName,
    arabicTextSlide: row.arabicTextSlide || row.portionLabel,
    englishBookHeading: row.englishBookHeading ?? undefined,
    audioTitle: row.audioTitle,
    audioUrl: media.audioUrl,
    audioDurationSeconds: row.audioDurationSeconds,
    explanationAudioTitle: row.explanationAudioTitle ?? undefined,
    explanationAudioUrl: media.explanationAudioUrl,
    explanationAudioDurationSeconds: row.explanationAudioDurationSeconds ?? undefined,
    explanationNotes: row.explanationNotes,
    photoUrl: media.photoUrl,
    bookPageReference: media.pdfUrl ?? row.bookPageReference ?? undefined,
  };
}

export function mutoonRowToBook(m: ApiMutoonRow): MutoonBook {
  return {
    id: m.id,
    title: m.title,
    arabicTitle: m.arabicTitle,
    author: m.author,
    arabicAuthor: m.arabicAuthor,
    discipline: m.discipline as MutoonBook['discipline'],
    level: m.level as MutoonBook['level'],
    totalSections: m.totalSections,
    totalLinesOrItems: m.totalLinesOrItems,
    summary: m.summary,
    sampleArabicExcerpt: m.sampleArabicExcerpt ?? '',
  };
}

// ── Form state ────────────────────────────────────────────────────────────────
interface PackFormState {
  batchId: string;
  courseId: string;
  mutoonId: string;
  weekNumber: string;
  category: ApiAssignmentCategory;
  portionLabel: string;
  arabicExcerpt: string;
  dueDate: string;
  writtenNotes: string;
  englishBookHeading: string;
  // Photo
  photoStorageKey: string;
  photoPreviewUrl: string;
  // Audio (matn)
  audioStorageKey: string;
  audioTitle: string;
  audioDurationMinutes: string;
  audioFileName: string;
  // Explanation: mode + data
  explanationMode: 'upload' | 'url';
  explanationAudioStorageKey: string;
  explanationAudioFileName: string;
  explanationAudioTitle: string;
  explanationAudioUrl: string;
  // Book pages: mode + data
  bookMode: 'pdf' | 'text';
  bookPdfStorageKey: string;
  bookPdfFileName: string;
  bookPageReference: string;
}

function emptyForm(batches: ApiBatch[]): PackFormState {
  const firstBatch = batches[0];
  return {
    batchId: firstBatch?.id ?? '',
    courseId: '',
    mutoonId: firstBatch?.currentMutoonId ?? '',
    weekNumber: '1',
    category: 'new_memorization',
    portionLabel: '',
    arabicExcerpt: '',
    dueDate: '',
    writtenNotes: '',
    englishBookHeading: '',
    photoStorageKey: '',
    photoPreviewUrl: '',
    audioStorageKey: '',
    audioTitle: '',
    audioDurationMinutes: '',
    audioFileName: '',
    explanationMode: 'url',
    explanationAudioStorageKey: '',
    explanationAudioFileName: '',
    explanationAudioTitle: '',
    explanationAudioUrl: '',
    bookMode: 'text',
    bookPdfStorageKey: '',
    bookPdfFileName: '',
    bookPageReference: '',
  };
}

function prefillForm(pack: ApiWeeklyPortionRow): PackFormState {
  const media = packMediaUrls(pack);
  return {
    batchId: pack.batchId,
    courseId: pack.courseId,
    mutoonId: pack.mutoonId,
    weekNumber: String(pack.weekNumber),
    category: (pack.assignment?.category ?? 'new_memorization') as ApiAssignmentCategory,
    portionLabel: pack.portionLabel,
    arabicExcerpt: pack.arabicTextSlide,
    dueDate: pack.assignment?.dueDate ?? '',
    writtenNotes: pack.explanationNotes,
    englishBookHeading: pack.englishBookHeading ?? '',
    photoStorageKey: pack.photoStorageKey ?? '',
    photoPreviewUrl: media.photoUrl ?? '',
    audioStorageKey: pack.audioStorageKey ?? '',
    audioTitle: pack.audioTitle,
    audioDurationMinutes: pack.audioDurationSeconds
      ? String(Math.round(pack.audioDurationSeconds / 60))
      : '',
    audioFileName: pack.audioStorageKey ? '(existing audio)' : '',
    explanationMode: pack.explanationAudioUrl ? 'url' : 'upload',
    explanationAudioStorageKey: pack.explanationAudioStorageKey ?? '',
    explanationAudioFileName: pack.explanationAudioStorageKey ? '(existing audio)' : '',
    explanationAudioTitle: pack.explanationAudioTitle ?? '',
    explanationAudioUrl: pack.explanationAudioUrl ?? '',
    bookMode: pack.bookPdfStorageKey ? 'pdf' : 'text',
    bookPdfStorageKey: pack.bookPdfStorageKey ?? '',
    bookPdfFileName: pack.bookPdfStorageKey ? '(existing PDF)' : '',
    bookPageReference: pack.bookPageReference ?? '',
  };
}

// ── Pack create/edit modal (shared by admin and teacher real-mode surfaces) ───
export function WeeklyPackModal({
  open,
  onClose,
  editPack,
  batches,
  allCourses,
  allMutoon,
  apiBase,
  defaultTeacherName,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  editPack: ApiWeeklyPortionRow | null;
  batches: ApiBatch[];
  allCourses: ApiCourseRow[];
  allMutoon: ApiMutoonRow[];
  /** '/api/admin/weekly-portions' or '/api/teacher/weekly-portions'. */
  apiBase: '/api/admin/weekly-portions' | '/api/teacher/weekly-portions';
  defaultTeacherName: string;
  onSuccess: () => void;
}) {
  const isEdit = editPack !== null;

  const [form, setForm] = useState<PackFormState>(() =>
    isEdit ? prefillForm(editPack!) : emptyForm(batches),
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingExpl, setUploadingExpl] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const explInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const set = (key: keyof PackFormState, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const filteredCourses = allCourses.filter((c) => c.batchId === form.batchId);
  const filteredMutoon = allMutoon.filter((m) =>
    filteredCourses.some((c) => c.mutoonId === m.id),
  );

  function handleBatchChange(nextBatchId: string) {
    const nextBatch = batches.find((b) => b.id === nextBatchId);
    setForm((prev) => ({
      ...prev,
      batchId: nextBatchId,
      courseId: '',
      mutoonId: nextBatch?.currentMutoonId ?? '',
    }));
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormError(null);
    try {
      const { storageKey, publicUrl } = await uploadToStorage(file, 'photo');
      setForm((prev) => ({ ...prev, photoStorageKey: storageKey, photoPreviewUrl: publicUrl }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleAudioChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    setFormError(null);
    try {
      const { storageKey } = await uploadToStorage(file, 'audio');
      setForm((prev) => ({ ...prev, audioStorageKey: storageKey, audioFileName: file.name }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
    }
  }

  async function handleExplAudioChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingExpl(true);
    setFormError(null);
    try {
      const { storageKey } = await uploadToStorage(file, 'explanation');
      setForm((prev) => ({
        ...prev,
        explanationAudioStorageKey: storageKey,
        explanationAudioFileName: file.name,
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Explanation audio upload failed.');
    } finally {
      setUploadingExpl(false);
    }
  }

  async function handlePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    setFormError(null);
    try {
      const { storageKey } = await uploadToStorage(file, 'pdf');
      setForm((prev) => ({
        ...prev,
        bookPdfStorageKey: storageKey,
        bookPdfFileName: file.name,
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.portionLabel.trim() || !form.batchId) {
      setFormError('Batch and portion label are required.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        batchId: form.batchId,
        courseId: form.courseId || undefined,
        mutoonId: form.mutoonId || undefined,
        weekNumber: form.weekNumber,
        category: form.category,
        portionLabel: form.portionLabel.trim(),
        // The Arabic slide is optional — the server falls back to the portion label.
        arabicTextSlide: form.arabicExcerpt.trim() || undefined,
        explanationNotes: form.writtenNotes.trim() || null,
        englishBookHeading: form.englishBookHeading.trim() || null,
        dueDate: form.dueDate || undefined,
        photoStorageKey: form.photoStorageKey || null,
        audioStorageKey: form.audioStorageKey || null,
        audioTitle: form.audioTitle.trim() || undefined,
        audioDurationSeconds: form.audioDurationMinutes
          ? Math.round(Number(form.audioDurationMinutes) * 60)
          : undefined,
        explanationAudioTitle: form.explanationAudioTitle.trim() || null,
        explanationAudioStorageKey:
          form.explanationMode === 'upload' ? form.explanationAudioStorageKey || null : null,
        explanationAudioUrl:
          form.explanationMode === 'url' ? form.explanationAudioUrl.trim() || null : null,
        bookPdfStorageKey: form.bookMode === 'pdf' ? form.bookPdfStorageKey || null : null,
        bookPageReference: form.bookMode === 'text' ? form.bookPageReference.trim() || null : null,
        title: `Week ${form.weekNumber} — ${form.portionLabel.trim()}`,
        publishedAt: new Date().toISOString(),
        teacherName: defaultTeacherName,
      };

      if (isEdit) {
        await apiFetch(`${apiBase}/${editPack!.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiFetch(apiBase, {
          method: 'POST',
          body: payload,
        });
      }
      onSuccess();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setFormError('A weekly portion already exists for this batch and week.');
      } else if (err instanceof ApiClientError && err.status === 403) {
        setFormError(err.message || 'Weekly Thathbeet is not active for this batch.');
      } else {
        setFormError(err instanceof Error ? err.message : 'Failed to save weekly package.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const anyUploading = uploadingPhoto || uploadingAudio || uploadingExpl || uploadingPdf;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Weekly Package' : 'Create Weekly Package'}
      description="Weekly portion pack with photo, audio, explanation, and book reference."
      size="lg"
    >
      <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-6">
        {formError && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* ── Assignment details ── */}
        <section className="space-y-4">
          <h4 className="text-sm font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-1.5">
            Assignment Details
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="wp-batch" required>
              <Select
                id="wp-batch"
                value={form.batchId}
                onChange={(e) => handleBatchChange(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Course (optional)" htmlFor="wp-course">
              <Select
                id="wp-course"
                value={form.courseId}
                onChange={(e) => set('courseId', e.target.value)}
              >
                <option value="">— auto-resolve by batch+mutoon —</option>
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Mutoon" htmlFor="wp-mutoon">
              <Select
                id="wp-mutoon"
                value={form.mutoonId}
                onChange={(e) => set('mutoonId', e.target.value)}
              >
                <option value="">— select Mutoon —</option>
                {filteredMutoon.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Category" htmlFor="wp-cat" required>
              <Select
                id="wp-cat"
                value={form.category}
                onChange={(e) => set('category', e.target.value as ApiAssignmentCategory)}
              >
                <option value="daily_thathbeet">Daily Thathbeet</option>
                <option value="new_memorization">New Memorization</option>
                <option value="weekly_thathbeet">Weekly Thathbeet</option>
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Week Number" htmlFor="wp-week" required>
              <Input
                id="wp-week"
                type="number"
                min={1}
                value={form.weekNumber}
                onChange={(e) => set('weekNumber', e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Due Date" htmlFor="wp-due">
              <Input
                id="wp-due"
                type="datetime-local"
                value={form.dueDate ? form.dueDate.slice(0, 16) : ''}
                onChange={(e) => set('dueDate', e.target.value ? `${e.target.value}:00Z` : '')}
              />
            </FieldWrapper>
            <FieldWrapper label="English Book Heading" htmlFor="wp-heading">
              <Input
                id="wp-heading"
                value={form.englishBookHeading}
                onChange={(e) => set('englishBookHeading', e.target.value)}
                placeholder="e.g., Principles of Aqeedah"
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Portion Label" htmlFor="wp-portion" required>
            <Input
              id="wp-portion"
              value={form.portionLabel}
              onChange={(e) => set('portionLabel', e.target.value)}
              placeholder="e.g., Principles 1–3 (Lines 1–8)"
            />
          </FieldWrapper>

          <FieldWrapper label="Arabic Matn Text (optional)" htmlFor="wp-arabic">
            <Textarea
              id="wp-arabic"
              dir="rtl"
              lang="ar"
              rows={4}
              className="font-arabic text-base"
              value={form.arabicExcerpt}
              onChange={(e) => set('arabicExcerpt', e.target.value)}
              placeholder="أدخل نص المتن المشكول... (اتركه فارغاً لاستخدام عنوان الجزء)"
            />
          </FieldWrapper>

          <FieldWrapper label="Written Notes / Explanation" htmlFor="wp-notes">
            <Textarea
              id="wp-notes"
              rows={2}
              value={form.writtenNotes}
              onChange={(e) => set('writtenNotes', e.target.value)}
              placeholder="Brief teacher notes visible to students"
            />
          </FieldWrapper>
        </section>

        {/* ── Portion photo/slide ── */}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-1.5">
            Portion Photo / Slide
          </h4>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { void handlePhotoChange(e); }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={uploadingPhoto}
              disabled={uploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
            >
              <ImageIcon className="w-4 h-4" />
              {uploadingPhoto ? 'Uploading…' : 'Choose Image'}
            </Button>
            {(form.photoPreviewUrl || form.photoStorageKey) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm((prev) => ({ ...prev, photoStorageKey: '', photoPreviewUrl: '' }))
                }
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Photo</span>
              </Button>
            )}
            {form.photoPreviewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={form.photoPreviewUrl}
                alt="Portion slide preview"
                className="h-16 w-auto rounded-lg border border-[#E7E9E3] object-contain"
              />
            )}
            {!form.photoPreviewUrl && form.photoStorageKey && (
              <span className="text-xs text-[#525D56]">📎 (existing photo)</span>
            )}
          </div>
        </section>

        {/* ── Matn recited audio ── */}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-1.5">
            Matn Recited Audio
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Audio Title" htmlFor="wp-audiotitle">
              <Input
                id="wp-audiotitle"
                value={form.audioTitle}
                onChange={(e) => set('audioTitle', e.target.value)}
                placeholder="e.g., Matn Recitation Week 5"
              />
            </FieldWrapper>
            <FieldWrapper label="Duration (minutes)" htmlFor="wp-audiodur">
              <Input
                id="wp-audiodur"
                type="number"
                min={0}
                step="0.5"
                value={form.audioDurationMinutes}
                onChange={(e) => set('audioDurationMinutes', e.target.value)}
                placeholder="e.g., 3.5"
              />
            </FieldWrapper>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => { void handleAudioChange(e); }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={uploadingAudio}
              disabled={uploadingAudio}
              onClick={() => audioInputRef.current?.click()}
            >
              {uploadingAudio ? 'Uploading…' : 'Upload Audio File'}
            </Button>
            {form.audioFileName && (
              <span className="text-xs text-[#525D56]">📎 {form.audioFileName}</span>
            )}
          </div>
        </section>

        {/* ── Sharh / Explanation ── */}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-1.5">
            Explanation (Sharh)
          </h4>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="expl-mode"
                value="url"
                checked={form.explanationMode === 'url'}
                onChange={() => set('explanationMode', 'url')}
                className="accent-[#173D35]"
              />
              YouTube / External URL
            </label>
            <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="expl-mode"
                value="upload"
                checked={form.explanationMode === 'upload'}
                onChange={() => set('explanationMode', 'upload')}
                className="accent-[#173D35]"
              />
              Upload Audio File
            </label>
          </div>

          <FieldWrapper label="Explanation Title" htmlFor="wp-expltitle">
            <Input
              id="wp-expltitle"
              value={form.explanationAudioTitle}
              onChange={(e) => set('explanationAudioTitle', e.target.value)}
              placeholder="e.g., Shaykh Sa'eed — Sharh Week 5"
            />
          </FieldWrapper>

          {form.explanationMode === 'url' ? (
            <FieldWrapper label="YouTube / External URL" htmlFor="wp-explurl">
              <Input
                id="wp-explurl"
                type="url"
                value={form.explanationAudioUrl}
                onChange={(e) => set('explanationAudioUrl', e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
              />
            </FieldWrapper>
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <input
                ref={explInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => { void handleExplAudioChange(e); }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={uploadingExpl}
                disabled={uploadingExpl}
                onClick={() => explInputRef.current?.click()}
              >
                {uploadingExpl ? 'Uploading…' : 'Upload Explanation Audio'}
              </Button>
              {form.explanationAudioFileName && (
                <span className="text-xs text-[#525D56]">📎 {form.explanationAudioFileName}</span>
              )}
            </div>
          )}
        </section>

        {/* ── Book pages ── */}
        <section className="space-y-3">
          <h4 className="text-sm font-semibold text-[#173D35] border-b border-[#E7E9E3] pb-1.5">
            Book Pages
          </h4>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="book-mode"
                value="text"
                checked={form.bookMode === 'text'}
                onChange={() => set('bookMode', 'text')}
                className="accent-[#173D35]"
              />
              Page Reference Text
            </label>
            <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="book-mode"
                value="pdf"
                checked={form.bookMode === 'pdf'}
                onChange={() => set('bookMode', 'pdf')}
                className="accent-[#173D35]"
              />
              Upload PDF
            </label>
          </div>

          {form.bookMode === 'text' ? (
            <FieldWrapper label="Page Reference" htmlFor="wp-pageref">
              <Textarea
                id="wp-pageref"
                rows={2}
                value={form.bookPageReference}
                onChange={(e) => set('bookPageReference', e.target.value)}
                placeholder="e.g., Mutoon Talibul Ilm Level 1, pp. 14–19"
              />
            </FieldWrapper>
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => { void handlePdfChange(e); }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={uploadingPdf}
                disabled={uploadingPdf}
                onClick={() => pdfInputRef.current?.click()}
              >
                <FileText className="w-4 h-4" />
                {uploadingPdf ? 'Uploading…' : 'Upload PDF'}
              </Button>
              {form.bookPdfFileName && (
                <span className="text-xs text-[#525D56]">📎 {form.bookPdfFileName}</span>
              )}
            </div>
          )}
        </section>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={submitting || anyUploading} disabled={submitting || anyUploading}>
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Package'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
