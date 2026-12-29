'use client';

import React, { useState, useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  FileText,
  Image as ImageIcon,
  Plus,
} from 'lucide-react';
import { LessonMaterial } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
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
import { packMediaUrls } from '@/lib/material-urls';
import type { ApiWeeklyPortionRow, ApiBatch, ApiCourseRow, ApiMutoonRow, ApiAssignmentCategory } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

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

// ── Form state type ───────────────────────────────────────────────────────────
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
  return {
    batchId: batches[0]?.id ?? '',
    courseId: '',
    mutoonId: '',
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

// ── Pack create/edit modal ────────────────────────────────────────────────────
function PackModal({
  open,
  onClose,
  editPack,
  batches,
  allCourses,
  allMutoon,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  editPack: ApiWeeklyPortionRow | null;
  batches: ApiBatch[];
  allCourses: ApiCourseRow[];
  allMutoon: ApiMutoonRow[];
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

  // Re-init form when modal opens
  React.useEffect(() => {
    if (open) {
      setForm(isEdit ? prefillForm(editPack!) : emptyForm(batches));
      setFormError(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (key: keyof PackFormState, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }));

  const filteredCourses = allCourses.filter((c) => c.batchId === form.batchId);
  const filteredMutoon = allMutoon.filter((m) =>
    filteredCourses.some((c) => c.mutoonId === m.id),
  );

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
    if (!form.portionLabel.trim() || !form.arabicExcerpt.trim() || !form.batchId) {
      setFormError('Batch, portion label, and Arabic text are required.');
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
        arabicTextSlide: form.arabicExcerpt.trim(),
        explanationNotes: form.writtenNotes.trim(),
        englishBookHeading: form.englishBookHeading.trim() || undefined,
        dueDate: form.dueDate || undefined,
        photoStorageKey: form.photoStorageKey || undefined,
        audioStorageKey: form.audioStorageKey || undefined,
        audioTitle: form.audioTitle.trim() || form.portionLabel.trim(),
        audioDurationSeconds: form.audioDurationMinutes
          ? Math.round(Number(form.audioDurationMinutes) * 60)
          : undefined,
        explanationAudioTitle: form.explanationAudioTitle.trim() || undefined,
        explanationAudioStorageKey:
          form.explanationMode === 'upload' ? form.explanationAudioStorageKey || undefined : undefined,
        explanationAudioUrl:
          form.explanationMode === 'url' ? form.explanationAudioUrl.trim() || undefined : undefined,
        bookPdfStorageKey:
          form.bookMode === 'pdf' ? form.bookPdfStorageKey || undefined : undefined,
        bookPageReference:
          form.bookMode === 'text' ? form.bookPageReference.trim() || undefined : undefined,
        // Required by POST but server can default these if omitted
        title: `Week ${form.weekNumber} — ${form.portionLabel.trim()}`,
        publishedAt: new Date().toISOString(),
        teacherName: 'Admin',
      };

      if (isEdit) {
        await apiFetch(`/api/admin/weekly-portions/${editPack!.id}`, {
          method: 'PUT',
          body: payload,
        });
      } else {
        await apiFetch('/api/admin/weekly-portions', {
          method: 'POST',
          body: payload,
        });
      }
      onSuccess();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save weekly package.');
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
                onChange={(e) => {
                  set('batchId', e.target.value);
                  set('courseId', '');
                  set('mutoonId', '');
                }}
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

          <FieldWrapper label="Arabic Matn Text" htmlFor="wp-arabic" required>
            <Textarea
              id="wp-arabic"
              dir="rtl"
              lang="ar"
              rows={4}
              className="font-arabic text-base"
              value={form.arabicExcerpt}
              onChange={(e) => set('arabicExcerpt', e.target.value)}
              placeholder="أدخل نص المتن المشكول..."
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
              disabled={uploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
            >
              <ImageIcon className="w-4 h-4" />
              {uploadingPhoto ? 'Uploading…' : 'Choose Image'}
            </Button>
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
          <Button type="submit" size="sm" disabled={submitting || anyUploading}>
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Package'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ── Pack card wrapper ─────────────────────────────────────────────────────────
function PackCard({
  pack,
  batchCode,
  onEdit,
}: {
  pack: ApiWeeklyPortionRow;
  batchCode: string;
  onEdit: (p: ApiWeeklyPortionRow) => void;
}) {
  const media = packMediaUrls(pack);
  return (
    <div className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#737B75]">
            {batchCode} · Week {pack.weekNumber}
          </p>
          <h3 className="font-semibold text-[#202923] mt-0.5 truncate">{pack.title}</h3>
          <p className="text-sm text-[#525D56] mt-0.5">{pack.portionLabel}</p>
          <p className="text-xs text-[#737B75] mt-0.5">By {pack.teacherName}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono-tabular text-[#737B75]">
            {pack.publishedAt?.slice(0, 10) ?? ''}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(pack)}
            aria-label={`Edit pack for week ${pack.weekNumber}`}
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </Button>
        </div>
      </div>

      {pack.arabicTextSlide && (
        <p
          dir="rtl"
          lang="ar"
          className="font-arabic text-base leading-relaxed text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3"
        >
          {pack.arabicTextSlide}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 text-xs text-[#525D56]">
        <span>🎵 {pack.audioTitle} · {Math.round(pack.audioDurationSeconds / 60)} min</span>
        {pack.assignment?.category && (
          <span className="px-2 py-0.5 rounded bg-[#EFF7F3] text-[#1E6B4B] border border-[#C2DFD2]">
            {pack.assignment.category.replace(/_/g, ' ')}
          </span>
        )}
        {media.photoUrl && (
          <span className="text-[#737B75]">📷 Photo attached</span>
        )}
        {media.explanationAudioUrl && (
          <span className="text-[#737B75]">📖 Sharh attached</span>
        )}
        {media.pdfUrl && (
          <span className="text-[#737B75]">📄 PDF attached</span>
        )}
      </div>

      {pack.explanationNotes && (
        <p className="text-xs text-[#525D56] leading-relaxed">
          {pack.explanationNotes.slice(0, 150)}
          {pack.explanationNotes.length > 150 ? '…' : ''}
        </p>
      )}
    </div>
  );
}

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
            <PackCard
              key={pack.id}
              pack={pack}
              batchCode={batch?.code ?? pack.batchId}
              onEdit={openEdit}
            />
          );
        })
      )}

      <PackModal
        key={modalOpen ? (editPack?.id ?? 'new') : 'closed'}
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
            <Button type="submit" size="sm" disabled={submitting}>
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
