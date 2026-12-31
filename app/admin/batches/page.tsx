'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  Edit3,
  FilePlus2,
  ImagePlus,
  Layers,
  Pencil,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminTeachers } from '@/hooks/admin/useAdminTeachers';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useAdminPrograms } from '@/hooks/admin/useAdminPrograms';
import { useAdminRegistrationForms } from '@/hooks/admin/useAdminRegistrationForms';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Batch } from '@/types/domain';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { DEFAULT_REGISTRATION_CONFIGURATION } from '@/lib/registration-config';
import type { ApiBatch, ApiScoringConfig } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminBatchesPage() {
  const router = useRouter();
  const batchesQ = useAdminBatches();
  const teachersQ = useAdminTeachers();
  const mutoonQ = useAdminMutoon();
  const programsQ = useAdminPrograms();
  const formsQ = useAdminRegistrationForms();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [mutating, setMutating] = useState<string | null>(null);
  const [admissionPrompt, setAdmissionPrompt] = useState<{ batchId: string; batchCode: string } | null>(null);

  // Banner upload state
  const [bannerPanelId, setBannerPanelId] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Scoring config modal state
  const [scoringBatch, setScoringBatch] = useState<ApiBatch | null>(null);
  const [scoringConfig, setScoringConfig] = useState<ApiScoringConfig | null>(null);
  const [scoringLoading, setScoringLoading] = useState(false);
  const [scoringSubmitting, setScoringSubmitting] = useState(false);
  const [scoringError, setScoringError] = useState<string | null>(null);

  // Delete / archive state
  const [deleteTarget, setDeleteTarget] = useState<ApiBatch | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<string | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<ApiBatch | null>(null);
  const [archiving, setArchiving] = useState(false);

  // Batch create/edit modal state
  const [batchFormOpen, setBatchFormOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<ApiBatch | null>(null);
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchFormError, setBatchFormError] = useState<string | null>(null);
  const [bfCode, setBfCode] = useState('');
  const [bfName, setBfName] = useState('');
  const [bfArabicName, setBfArabicName] = useState('');
  const [bfLevel, setBfLevel] = useState<'Foundational' | 'Intermediate' | 'Advanced'>('Foundational');
  const [bfStatus, setBfStatus] = useState<'enrolling' | 'active' | 'completed' | 'archived'>('enrolling');
  const [bfStartDate, setBfStartDate] = useState('');
  const [bfTimeZone, setBfTimeZone] = useState('Asia/Karachi (PKT UTC+5)');
  const [bfLeadTeacherId, setBfLeadTeacherId] = useState('');
  const [bfCurrentMutoonId, setBfCurrentMutoonId] = useState('');
  const [bfWeeklyOverride, setBfWeeklyOverride] = useState<'inherit' | 'enabled' | 'disabled'>('inherit');
  const [bfStudyDays, setBfStudyDays] = useState('Sunday, Monday, Tuesday, Wednesday, Thursday');
  const [bfSummary, setBfSummary] = useState('');
  const [bfAudience, setBfAudience] = useState<'open' | 'sisters_only' | 'brothers_only'>('open');
  const [bfDeadline, setBfDeadline] = useState('');
  const [bfSupervisors, setBfSupervisors] = useState('');
  const [bfRegistrationOpen, setBfRegistrationOpen] = useState(false);
  const [bfCurriculumTexts, setBfCurriculumTexts] = useState<string[]>([]);

  if (batchesQ.isLoading || teachersQ.isLoading || mutoonQ.isLoading) {
    return <QuerySkeleton text="Loading batches…" />;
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

  const batches = batchesQ.data ?? [];
  const teachers = teachersQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];
  const admissionForms = (formsQ.data ?? []).filter(
    (form) => form.formType === 'new_admission',
  );

  const findAdmissionForm = (batchId: string) =>
    admissionForms.find((form) => form.batches.some((b) => b.id === batchId));

  const handleToggleRegistration = async (
    batchId: string,
    currentStatus: string,
    batchCode: string,
  ) => {
    const nextStatus = currentStatus === 'enrolling' ? 'active' : 'enrolling';
    setMutating(batchId);
    try {
      await apiFetch(`/api/admin/batches/${batchId}`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice(
        nextStatus === 'enrolling'
          ? `Opened public registration window for ${batchCode}.`
          : `Closed public registration for ${batchCode} and moved cohort to Active classes.`,
      );
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : 'Failed to update batch registration status.',
      );
    } finally {
      setMutating(null);
    }
  };

  const openBannerPanel = (batchId: string) => {
    setBannerPanelId(batchId);
    setBannerFile(null);
    setBannerPreviewUrl(null);
    setBannerError(null);
  };

  const closeBannerPanel = () => {
    setBannerPanelId(null);
    setBannerFile(null);
    if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    setBannerPreviewUrl(null);
    setBannerError(null);
  };

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!ALLOWED.includes(file.type)) {
      setBannerError('Only JPEG, PNG, WebP, or GIF images are accepted.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBannerError('Image must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setBannerFile(file);
    if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    setBannerPreviewUrl(URL.createObjectURL(file));
    setBannerError(null);
  };

  const handleBannerUpload = async (batchId: string) => {
    if (!bannerFile) {
      setBannerError('Please select an image file first.');
      return;
    }
    setBannerUploading(true);
    setBannerError(null);
    try {
      // Upload via server-side proxy — avoids browser→Supabase CORS issues.
      const form = new FormData();
      form.append('file', bannerFile);
      const token = (await import('@/lib/auth-store')).authStore.getToken();
      const res = await fetch(`/api/admin/batches/${batchId}/banner`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
        credentials: 'include',
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(payload.error ?? `Upload failed (${res.status})`);
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice('Banner image uploaded successfully.');
      closeBannerPanel();
    } catch (error) {
      setBannerError(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBannerUploading(false);
    }
  };

  const handleBannerRemove = async (batchId: string) => {
    setBannerUploading(true);
    setBannerError(null);
    try {
      await apiFetch(`/api/admin/batches/${batchId}/banner`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice('Banner image removed.');
      closeBannerPanel();
    } catch (error) {
      setBannerError(error instanceof Error ? error.message : 'Remove failed.');
    } finally {
      setBannerUploading(false);
    }
  };

  const openScoringModal = async (batch: ApiBatch) => {
    setScoringBatch(batch);
    setScoringConfig(null);
    setScoringError(null);
    setScoringLoading(true);
    try {
      const cfg = await apiFetch<ApiScoringConfig>(`/api/admin/batches/${batch.id}/scoring`);
      setScoringConfig(cfg);
    } catch (err) {
      setScoringError(err instanceof Error ? err.message : 'Failed to load scoring config.');
    } finally {
      setScoringLoading(false);
    }
  };

  const handleSaveScoring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoringBatch || !scoringConfig) return;
    setScoringSubmitting(true);
    setScoringError(null);
    try {
      await apiFetch(`/api/admin/batches/${scoringBatch.id}/scoring`, {
        method: 'PUT',
        body: scoringConfig,
      });
      setNotice(`Scoring configuration updated for ${scoringBatch.code}.`);
      setScoringBatch(null);
    } catch (err) {
      setScoringError(err instanceof Error ? err.message : 'Failed to save scoring config.');
    } finally {
      setScoringSubmitting(false);
    }
  };

  const updScoring = (field: keyof ApiScoringConfig, value: unknown) => {
    setScoringConfig((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleDeleteClick = async (batch: ApiBatch) => {
    setDeleteBlocked(null);
    setDeleteConfirmText('');
    setDeleteTarget(batch);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/batches/${deleteTarget.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice(`Batch ${deleteTarget.code} permanently deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete failed.';
      // 409 means protected records exist — surface the reason
      setDeleteBlocked(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleArchiveConfirm = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await apiFetch(`/api/admin/batches/${archiveTarget.id}`, {
        method: 'PATCH',
        body: { status: 'archived' },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setNotice(`Batch ${archiveTarget.code} archived. All historical records are preserved.`);
      setArchiveTarget(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Archive failed.');
      setArchiveTarget(null);
    } finally {
      setArchiving(false);
    }
  };

  // ── Batch create/edit handlers ───────────────────────────────────────────────
  const openCreateBatch = () => {
    setEditingBatch(null);
    setBfCode(''); setBfName(''); setBfArabicName('');
    setBfLevel('Foundational'); setBfStatus('enrolling');
    setBfStartDate(new Date().toISOString().slice(0, 10));
    setBfTimeZone('Asia/Karachi (PKT UTC+5)');
    setBfLeadTeacherId(''); setBfCurrentMutoonId('');
    setBfWeeklyOverride('inherit');
    setBfStudyDays('Sunday, Monday, Tuesday, Wednesday, Thursday');
    setBfSummary(''); setBfAudience('open');
    setBfDeadline(''); setBfSupervisors('');
    setBfRegistrationOpen(false);
    setBfCurriculumTexts([...DEFAULT_REGISTRATION_CONFIGURATION.textsFallback]);
    setBatchFormError(null);
    setBatchFormOpen(true);
  };

  const openEditBatch = (b: ApiBatch) => {
    setEditingBatch(b);
    setBfCode(b.code ?? ''); setBfName(b.name ?? ''); setBfArabicName(b.arabicName ?? '');
    setBfLevel((b.level as 'Foundational' | 'Intermediate' | 'Advanced') ?? 'Foundational');
    setBfStatus((b.status as 'enrolling' | 'active' | 'completed' | 'archived') ?? 'active');
    setBfStartDate(b.startDate ?? ''); setBfTimeZone(b.timeZone ?? '');
    setBfLeadTeacherId(b.leadTeacherId ?? '');
    setBfCurrentMutoonId(b.currentMutoonId ?? '');
    setBfWeeklyOverride((b.weeklyThathbeetOverride as 'inherit' | 'enabled' | 'disabled') ?? 'inherit');
    setBfStudyDays(Array.isArray(b.studyDays) ? b.studyDays.join(', ') : '');
    setBfSummary(b.summary ?? ''); setBfAudience((b.audienceRestriction as 'open' | 'sisters_only' | 'brothers_only') ?? 'open');
    setBfDeadline(b.registrationDeadline ?? ''); setBfSupervisors(b.supervisors ?? '');
    setBfRegistrationOpen((b as ApiBatch & { registrationOpen?: boolean }).registrationOpen ?? false);
    setBfCurriculumTexts(
      Array.isArray(b.curriculumTexts) && b.curriculumTexts.length > 0
        ? [...b.curriculumTexts]
        : [...DEFAULT_REGISTRATION_CONFIGURATION.textsFallback],
    );
    setBatchFormError(null);
    setBatchFormOpen(true);
  };

  const handleBatchSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bfName.trim() || !bfSummary.trim()) {
      setBatchFormError('Batch name and summary are required.');
      return;
    }
    if (!editingBatch && !bfCode.trim()) {
      setBatchFormError('Batch code is required.');
      return;
    }
    setBatchSaving(true); setBatchFormError(null);
    try {
      const programs = programsQ.data ?? [];
      const payload = {
        name: bfName.trim(), arabicName: bfArabicName.trim() || bfName.trim(),
        level: bfLevel, status: bfStatus, startDate: bfStartDate,
        timeZone: bfTimeZone.trim(), summary: bfSummary.trim(),
        leadTeacherId: bfLeadTeacherId || null,
        currentMutoonId: bfCurrentMutoonId || null,
        weeklyThathbeetOverride: bfWeeklyOverride,
        studyDays: bfStudyDays.split(',').map((s) => s.trim()).filter(Boolean),
        audienceRestriction: bfAudience || null,
        registrationDeadline: bfDeadline.trim() || null,
        supervisors: bfSupervisors.trim() || null,
        registrationOpen: bfRegistrationOpen,
        curriculumTexts: bfCurriculumTexts.map((t) => t.trim()).filter(Boolean),
      };
      if (editingBatch) {
        await apiFetch(`/api/admin/batches/${editingBatch.id}`, { method: 'PUT', body: payload });
        setNotice(`Updated batch ${editingBatch.code}.`);
      } else {
        const programId = programs[0]?.id;
        if (!programId) throw new Error('No program found. Please seed the program first.');
        const created = await apiFetch<ApiBatch>('/api/admin/batches', {
          method: 'POST',
          body: { ...payload, programId, code: bfCode.trim() },
        });
        setNotice(`Created new batch ${bfCode.trim()}.`);
        setAdmissionPrompt({
          batchId: created.id,
          batchCode: created.code ?? bfCode.trim(),
        });
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'batches'] });
      setBatchFormOpen(false);
    } catch (err) {
      setBatchFormError(err instanceof Error ? err.message : 'Failed to save batch.');
    } finally {
      setBatchSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Cohort Architecture · {batches.length} Configured Batches
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Batch Creation &amp; Curriculum Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Open or close registration windows per batch, and view each batch&apos;s configuration.
          </p>
        </div>
        <Button onClick={openCreateBatch}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Batch</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {admissionPrompt && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F7F5ED] border border-[#D4D8CE] rounded-xl px-4 py-3">
          <p className="text-sm text-[#202923]">
            Batch created! Would you like to create an admission form for this batch?
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() =>
                router.push(
                  `/admin/registration-forms/new/admission?batchId=${admissionPrompt.batchId}`,
                )
              }
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Admission Form</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setAdmissionPrompt(null)}>
              <span>Not Now</span>
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {batches.map((batch) => {
          const teacher = teachers.find((t) => t.id === batch.leadTeacherId);
          const currentMatn = mutoon.find((m) => m.id === batch.currentMutoonId);
          const admissionForm = findAdmissionForm(batch.id);

          return (
            <Card key={batch.id}>
              <CardHeader
                title={`${batch.code} — ${batch.name}`}
                subtitle={`Start: ${batch.startDate} · ${batch.timeZone}`}
                action={<StatusBadge status={batch.status} />}
              />

              <div className="mt-4 space-y-4">
                <p className="text-sm text-[#525D56]">{batch.summary}</p>

                <div className="grid grid-cols-2 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 text-xs">
                  <div>
                    <p className="text-[#737B75]">Current Active Matn</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {currentMatn?.title ?? '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Lead Teacher</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {teacher?.fullName ?? 'No lead teacher'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Study Days</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {batch.studyDays?.join(', ') || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Level</p>
                    <p className="font-semibold text-[#202923] mt-0.5">{batch.level}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E7E9E3] flex flex-wrap gap-2">
                    {batch.status !== 'completed' && batch.status !== 'archived' && (
                      <Button
                        variant={batch.status === 'enrolling' ? 'secondary' : 'outline'}
                        size="sm"
                        disabled={mutating === batch.id}
                        onClick={() =>
                          void handleToggleRegistration(batch.id, batch.status, batch.code)
                        }
                      >
                        {batch.status === 'enrolling' ? (
                          <>
                            <DoorClosed className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Close Registration</span>
                          </>
                        ) : (
                          <>
                            <DoorOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Registration</span>
                          </>
                        )}
                      </Button>
                    )}
                    {batch.status !== 'archived' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          bannerPanelId === batch.id ? closeBannerPanel() : openBannerPanel(batch.id)
                        }
                      >
                        <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Banner Image</span>
                      </Button>
                    )}
                    {batch.status !== 'archived' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void openScoringModal(batch)}
                      >
                        <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Scoring Config</span>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(
                          admissionForm
                            ? `/admin/registration-forms/${admissionForm.id}/edit`
                            : `/admin/registration-forms/new/admission?batchId=${batch.id}`,
                        )
                      }
                    >
                      {admissionForm ? (
                        <>
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit Admission Form</span>
                        </>
                      ) : (
                        <>
                          <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Create Admission Form</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditBatch(batch)}
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit Batch</span>
                    </Button>
                    {batch.status !== 'archived' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setArchiveTarget(batch)}
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleDeleteClick(batch)}
                      className="text-[#B42318] border-[#F0C7C3] hover:bg-[#FDF3F2]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  </div>

                {bannerPanelId === batch.id && (
                  <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#202923]">Registration Banner Image</p>
                      <button type="button" onClick={closeBannerPanel} className="text-[#737B75] hover:text-[#202923]" aria-label="Close banner panel">
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {batch.bannerImageUrl && (
                      <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={batch.bannerImageUrl} alt="Current banner" className="w-20 h-28 object-contain rounded border border-[#E7E9E3] bg-white" />
                        <Button variant="outline" size="sm" loading={bannerUploading} disabled={bannerUploading} onClick={() => void handleBannerRemove(batch.id)}>
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </Button>
                      </div>
                    )}

                    {bannerPreviewUrl && (
                      <div>
                        <p className="text-xs text-[#737B75] mb-1">Preview</p>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bannerPreviewUrl} alt="Selected banner preview" className="w-20 h-28 object-contain rounded border border-[#E7E9E3] bg-white" />
                      </div>
                    )}

                    <div className="space-y-2">
                      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="text-xs text-[#525D56]" onChange={handleBannerFileChange} />
                      {bannerError && (
                        <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{bannerError}</span>
                        </div>
                      )}
                      <Button size="sm" loading={bannerUploading} disabled={!bannerFile || bannerUploading} onClick={() => void handleBannerUpload(batch.id)}>
                        {bannerUploading ? 'Uploading…' : 'Save Banner'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Scoring config modal */}
      <Modal
        open={Boolean(scoringBatch)}
        onClose={() => setScoringBatch(null)}
        title={`Scoring Configuration — ${scoringBatch?.code ?? ''}`}
        description="Configure component maximums, exam settings, and enabled toggles for this batch."
        size="lg"
      >
        {scoringLoading ? (
          <p className="text-sm text-[#737B75]">Loading scoring configuration…</p>
        ) : scoringError && !scoringConfig ? (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{scoringError}</span>
          </div>
        ) : scoringConfig ? (
          <form onSubmit={(e) => void handleSaveScoring(e)} className="space-y-5">
            {scoringError && (
              <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{scoringError}</span>
              </div>
            )}
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">Score Maximums</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <FieldWrapper label="Max Thathbeet" htmlFor="sc-maxThathbeet">
                  <Input id="sc-maxThathbeet" type="number" min={0} value={String(scoringConfig.maxThathbeet)} onChange={(e) => updScoring('maxThathbeet', e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Max New Memorization" htmlFor="sc-maxNewMem">
                  <Input id="sc-maxNewMem" type="number" min={0} value={String(scoringConfig.maxNewMemorization)} onChange={(e) => updScoring('maxNewMemorization', e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Max Live Recital" htmlFor="sc-maxRecital">
                  <Input id="sc-maxRecital" type="number" min={0} value={String(scoringConfig.maxLiveRecital)} onChange={(e) => updScoring('maxLiveRecital', e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Max Weekly Thathbeet" htmlFor="sc-maxWeekly">
                  <Input id="sc-maxWeekly" type="number" min={0} value={String(scoringConfig.maxWeeklyThathbeet)} onChange={(e) => updScoring('maxWeeklyThathbeet', e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Max Written Exam" htmlFor="sc-maxWritten">
                  <Input id="sc-maxWritten" type="number" min={0} value={String(scoringConfig.maxWrittenExam)} onChange={(e) => updScoring('maxWrittenExam', e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Max Oral Exam" htmlFor="sc-maxOral">
                  <Input id="sc-maxOral" type="number" min={0} value={String(scoringConfig.maxOralExam)} onChange={(e) => updScoring('maxOralExam', e.target.value)} />
                </FieldWrapper>
              </div>
            </section>
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">Exam Settings</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Pass Percentage (%)" htmlFor="sc-passPct">
                  <Input id="sc-passPct" type="number" min={1} max={100} value={String(scoringConfig.examPassPercentage)} onChange={(e) => updScoring('examPassPercentage', Number(e.target.value))} />
                </FieldWrapper>
                <FieldWrapper label="Recital Calculation Method" htmlFor="sc-recMethod">
                  <Select id="sc-recMethod" value={scoringConfig.recitalCalculationMethod} onChange={(e) => updScoring('recitalCalculationMethod', e.target.value as ApiScoringConfig['recitalCalculationMethod'])}>
                    <option value="sum">Sum</option>
                    <option value="average">Average</option>
                    <option value="convert_to_fixed">Convert to Fixed</option>
                  </Select>
                </FieldWrapper>
              </div>
              {scoringConfig.recitalCalculationMethod === 'convert_to_fixed' && (
                <FieldWrapper label="Recital Convert Target" htmlFor="sc-recTarget">
                  <Input id="sc-recTarget" type="number" min={0} value={String(scoringConfig.recitalConvertTarget ?? '')} onChange={(e) => updScoring('recitalConvertTarget', e.target.value || null)} />
                </FieldWrapper>
              )}
            </section>
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">Component Toggles</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([
                  ['useThathbeet', 'Daily Thathbeet'],
                  ['useNewMemorization', 'New Memorization'],
                  ['useLiveRecital', 'Live Recital'],
                  ['useWeeklyThathbeet', 'Weekly Thathbeet'],
                  ['useWrittenExam', 'Written Exam'],
                  ['useOralExam', 'Oral Exam'],
                ] as [keyof ApiScoringConfig, string][]).map(([field, label]) => (
                  <label key={field} className="flex items-center gap-2 text-xs text-[#202923] cursor-pointer">
                    <input type="checkbox" checked={Boolean(scoringConfig[field])} onChange={(e) => updScoring(field, e.target.checked)} className="accent-[#173D35]" />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </section>
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={() => setScoringBatch(null)}>Cancel</Button>
              <Button type="submit" size="sm" disabled={scoringLoading || scoringSubmitting || !scoringConfig}>
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Scoring Config</span>
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>

      {/* ── Archive Confirmation Modal ─────────────────────────────────── */}
      <Modal
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title={`Archive Batch — ${archiveTarget?.code ?? ''}`}
        description="Archiving preserves all student records, results, and historical data. The batch will no longer appear in new registration options."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#525D56]">
            You are about to archive <strong className="text-[#202923]">{archiveTarget?.name}</strong>.
            All enrolled students, submissions, results, and recordings will remain intact and
            accessible to administrators.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setArchiveTarget(null)} disabled={archiving}>Cancel</Button>
            <Button size="sm" disabled={archiving} onClick={() => void handleArchiveConfirm()}>
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{archiving ? 'Archiving…' : 'Archive Batch'}</span>
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Delete Confirmation Modal ─────────────────────────────────────── */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => { setDeleteTarget(null); setDeleteBlocked(null); setDeleteConfirmText(''); }}
        title={`Delete Batch — ${deleteTarget?.code ?? ''}`}
        description="Permanent deletion cannot be undone."
      >
        <div className="space-y-4">
          {deleteBlocked ? (
            <>
              <div className="flex items-start gap-2 text-sm text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{deleteBlocked}</span>
              </div>
              <p className="text-sm text-[#525D56]">
                Use <strong>Archive Batch</strong> to safely retire this batch while keeping all
                historical records intact.
              </p>
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
                <Button variant="outline" size="sm" onClick={() => { setDeleteTarget(null); setDeleteBlocked(null); }}>Close</Button>
                <Button size="sm" onClick={() => { const t = deleteTarget; setDeleteTarget(null); setDeleteBlocked(null); if (t) setArchiveTarget(t); }}>
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Archive Instead</span>
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-[#525D56]">
                You are about to <strong className="text-[#B42318]">permanently delete</strong>{' '}
                <strong className="text-[#202923]">{deleteTarget?.name}</strong>. This action
                cannot be undone. The batch and all its configuration will be removed.
              </p>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#202923]">
                  Type <span className="font-mono bg-[#FAF8F2] px-1 rounded">{deleteTarget?.code}</span> to confirm:
                </p>
                <Input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={deleteTarget?.code ?? ''}
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
                <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
                <Button
                  size="sm"
                  disabled={deleting || deleteConfirmText !== deleteTarget?.code}
                  onClick={() => void handleDeleteConfirm()}
                  className="bg-[#B42318] hover:bg-[#922018] text-white border-transparent"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{deleting ? 'Deleting…' : 'Permanently Delete'}</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
      <Modal
        open={batchFormOpen}
        onClose={() => setBatchFormOpen(false)}
        title={editingBatch ? `Edit Batch — ${editingBatch.code}` : 'Create New Batch'}
        description={editingBatch ? 'Update batch configuration.' : 'Configure a new cohort. All fields can be edited after creation.'}
      >
        <form onSubmit={(e) => void handleBatchSave(e)} className="space-y-4">
          {batchFormError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{batchFormError}</span>
            </div>
          )}

          {!editingBatch && (
            <FieldWrapper label="Batch Code" htmlFor="bf-code" required hint="e.g. SN-B05 — cannot be changed after creation">
              <Input id="bf-code" value={bfCode} onChange={(e) => setBfCode(e.target.value)} placeholder="SN-B05" />
            </FieldWrapper>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Batch Name" htmlFor="bf-name" required>
              <Input id="bf-name" value={bfName} onChange={(e) => setBfName(e.target.value)} placeholder="Mutoon Talib Al-'Ilm Level 1 — Batch 5" />
            </FieldWrapper>
            <FieldWrapper label="Arabic Name" htmlFor="bf-arabic">
              <Input id="bf-arabic" value={bfArabicName} onChange={(e) => setBfArabicName(e.target.value)} placeholder="الدفعة الخامسة" dir="rtl" lang="ar" className="font-arabic" />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldWrapper label="Level" htmlFor="bf-level">
              <Select id="bf-level" value={bfLevel} onChange={(e) => setBfLevel(e.target.value as 'Foundational' | 'Intermediate' | 'Advanced')}>
                <option value="Foundational">Foundational</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Status" htmlFor="bf-status">
              <Select id="bf-status" value={bfStatus} onChange={(e) => setBfStatus(e.target.value as 'enrolling' | 'active' | 'completed')}>
                <option value="enrolling">Enrolling</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Audience" htmlFor="bf-audience">
              <Select id="bf-audience" value={bfAudience} onChange={(e) => setBfAudience(e.target.value as 'open' | 'sisters_only' | 'brothers_only')}>
                <option value="open">Open</option>
                <option value="sisters_only">Sisters Only</option>
                <option value="brothers_only">Brothers Only</option>
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Start Date" htmlFor="bf-start">
              <Input id="bf-start" type="date" value={bfStartDate} onChange={(e) => setBfStartDate(e.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="Registration Deadline" htmlFor="bf-deadline">
              <Input id="bf-deadline" type="date" value={bfDeadline} onChange={(e) => setBfDeadline(e.target.value)} />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Timezone" htmlFor="bf-tz" hint="e.g. Asia/Karachi (PKT UTC+5)">
            <Input id="bf-tz" value={bfTimeZone} onChange={(e) => setBfTimeZone(e.target.value)} placeholder="Asia/Karachi (PKT UTC+5)" />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Lead Teacher" htmlFor="bf-teacher">
              <Select id="bf-teacher" value={bfLeadTeacherId} onChange={(e) => setBfLeadTeacherId(e.target.value)}>
                <option value="">— None assigned —</option>
                {(teachersQ.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>{t.fullName}</option>
                ))}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Current Mutoon" htmlFor="bf-mutoon">
              <Select id="bf-mutoon" value={bfCurrentMutoonId} onChange={(e) => setBfCurrentMutoonId(e.target.value)}>
                <option value="">— Not set —</option>
                {(mutoonQ.data ?? []).map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Weekly Thathbeet Override" htmlFor="bf-weekly" hint="'Inherit' uses the platform default setting">
              <Select id="bf-weekly" value={bfWeeklyOverride} onChange={(e) => setBfWeeklyOverride(e.target.value as 'inherit' | 'enabled' | 'disabled')}>
                <option value="inherit">Inherit platform default</option>
                <option value="enabled">Enabled (force on)</option>
                <option value="disabled">Disabled (force off)</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Study Days" htmlFor="bf-days" hint="Comma-separated day names">
              <Input id="bf-days" value={bfStudyDays} onChange={(e) => setBfStudyDays(e.target.value)} placeholder="Sunday, Monday, Tuesday, Wednesday, Thursday" />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Supervisors" htmlFor="bf-supervisors">
            <Input id="bf-supervisors" value={bfSupervisors} onChange={(e) => setBfSupervisors(e.target.value)} placeholder="Ustadha Umm Hudhayfah & Ustadha Umm Abdullah" />
          </FieldWrapper>

          <FieldWrapper label="Batch Summary" htmlFor="bf-summary" required>
            <Textarea id="bf-summary" rows={2} value={bfSummary} onChange={(e) => setBfSummary(e.target.value)} placeholder="Brief description of this cohort's current stage and learning focus." />
          </FieldWrapper>

          {/* Registration Open toggle */}
          <div className="flex items-center gap-3 p-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg">
            <input
              id="bf-reg-open"
              type="checkbox"
              checked={bfRegistrationOpen}
              onChange={(e) => setBfRegistrationOpen(e.target.checked)}
              className="w-4 h-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer"
            />
            <label htmlFor="bf-reg-open" className="text-sm font-medium text-[#202923] cursor-pointer select-none">
              Registration Open — allow new students to apply via the public registration page
            </label>
          </div>

          {/* Curriculum Texts editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#202923]">Curriculum Texts</p>
              <button
                type="button"
                onClick={() => setBfCurriculumTexts((prev) => [...prev, ''])}
                className="text-xs font-medium text-[#173D35] hover:underline"
              >
                + Add Text
              </button>
            </div>
            {bfCurriculumTexts.length === 0 && (
              <p className="text-xs text-[#737B75] italic">No curriculum texts added yet.</p>
            )}
            {bfCurriculumTexts.map((text, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={text}
                  onChange={(e) => {
                    const updated = [...bfCurriculumTexts];
                    updated[idx] = e.target.value;
                    setBfCurriculumTexts(updated);
                  }}
                  placeholder={`e.g. ${idx + 1}. Nawaaqid Al-Islam (Nullifiers of Islam)`}
                />
                <button
                  type="button"
                  onClick={() => setBfCurriculumTexts((prev) => prev.filter((_, i) => i !== idx))}
                  className="shrink-0 text-[#B00020] hover:text-[#8A0010] text-sm font-bold px-1"
                  aria-label="Remove text"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setBatchFormOpen(false)} disabled={batchSaving}>Cancel</Button>
            <Button type="submit" size="sm" disabled={batchSaving}>
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{batchSaving ? 'Saving…' : editingBatch ? 'Save Changes' : 'Create Batch'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function MockAdminBatchesPage() {
  const {
    batches,
    enrollingBatches,
    mutoon,
    teachers,
    createBatchMock,
    updateBatchMock,
    setBatchStatusMock,
  } = useSabeel();

  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [arabicName, setArabicName] = useState('');
  const [level, setLevel] = useState<Batch['level']>('Foundational');
  const [status, setStatus] = useState<Batch['status']>('enrolling');
  const [startDate, setStartDate] = useState('2027-01-10');
  const [timeZone, setTimeZone] = useState('Asia/Karachi (PKT UTC+5)');
  const [leadTeacherId, setLeadTeacherId] = useState(teachers[0]?.id ?? '');
  const [currentMutoonId, setCurrentMutoonId] = useState(mutoon[0]?.id ?? '');
  const [completedMutoonIds, setCompletedMutoonIds] = useState<string[]>([]);
  const [weeklyEnabled, setWeeklyEnabled] = useState(false);
  const [weeklyNote, setWeeklyNote] = useState('');
  const [studyDays, setStudyDays] = useState('Sunday, Monday, Tuesday, Wednesday, Thursday');
  const [summary, setSummary] = useState('');
  const [audienceRestriction, setAudienceRestriction] =
    useState<NonNullable<Batch['audienceRestriction']>>('sisters_only');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [supervisors, setSupervisors] = useState(
    'Ustadha Umm Hudhayfah & Ustadha Umm Abdullah'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    const nextNum = batches.length + 5;
    setEditingBatch(null);
    setCode(`SN-B0${nextNum}`);
    setName(`Mutoon Talib Al-'Ilm Level 1 — Batch ${nextNum} (Sisters Only)`);
    setArabicName('');
    setLevel('Foundational');
    setStatus('enrolling');
    setStartDate('2027-02-01');
    setTimeZone('Asia/Karachi (PKT UTC+5)');
    setLeadTeacherId(teachers[0]?.id ?? '');
    setCurrentMutoonId('matn-nawaaqid-islam');
    setCompletedMutoonIds([]);
    setWeeklyEnabled(false);
    setWeeklyNote('');
    setStudyDays('Sunday, Monday, Tuesday, Wednesday, Thursday');
    setSummary(
      "Level 1 cohort with recorded lectures of Shaykh Sa\u2019eed Hassan and written commentary of Shaykh Salih Al-Fawzan."
    );
    setAudienceRestriction('sisters_only');
    setRegistrationDeadline('2027-01-25');
    setSupervisors("Ustadha Umm Hudhayfah & Ustadha Umm Abdullah (Daa\u2019iyaat in Madinah)");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (batch: Batch) => {
    setEditingBatch(batch);
    setCode(batch.code);
    setName(batch.name);
    setArabicName(batch.arabicName);
    setLevel(batch.level);
    setStatus(batch.status);
    setStartDate(batch.startDate);
    setTimeZone(batch.timeZone);
    setLeadTeacherId(batch.leadTeacherId);
    setCurrentMutoonId(batch.currentMutoonId);
    setCompletedMutoonIds(batch.completedMutoonIds);
    setWeeklyEnabled(batch.weeklyThathbeetEnabled);
    setWeeklyNote(batch.weeklyThathbeetNote ?? '');
    setStudyDays(batch.studyDays.join(', '));
    setSummary(batch.summary);
    setAudienceRestriction(batch.audienceRestriction ?? 'sisters_only');
    setRegistrationDeadline(batch.registrationDeadline ?? '');
    setSupervisors(batch.supervisors ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const toggleCompletedMatn = (matnId: string) => {
    setCompletedMutoonIds((prev) => {
      const next = prev.includes(matnId) ? prev.filter((id) => id !== matnId) : [...prev, matnId];
      if (next.length === 0) {
        setWeeklyEnabled(false);
      }
      return next;
    });
  };

  const handleToggleRegistrationWindow = (batch: Batch) => {
    if (batch.status === 'enrolling') {
      setBatchStatusMock(batch.id, 'active');
      setNotice(
        `Closed public registration for ${batch.code} and moved cohort to Active classes.`
      );
    } else {
      setBatchStatusMock(batch.id, 'enrolling');
      setNotice(`Opened public registration window for ${batch.code} (${batch.name}).`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || (!editingBatch && !code.trim())) {
      setFormError('Please provide the batch code and name.');
      return;
    }

    const effectiveWeekly = weeklyEnabled && completedMutoonIds.length > 0;

    if (editingBatch) {
      updateBatchMock({
        batchId: editingBatch.id,
        name: name.trim(),
        level,
        status,
        timeZone: timeZone.trim(),
        leadTeacherId,
        currentMutoonId,
        completedMutoonIds,
        weeklyThathbeetEnabled: effectiveWeekly,
        weeklyThathbeetNote: weeklyNote.trim() || undefined,
        audienceRestriction,
        registrationDeadline: registrationDeadline.trim() || undefined,
        supervisors: supervisors.trim() || undefined,
      });
      setNotice(`Updated configuration for ${editingBatch.code} (${name.trim()}).`);
    } else {
      createBatchMock({
        code: code.trim(),
        name: name.trim(),
        arabicName: arabicName.trim() || name.trim(),
        level,
        startDate,
        timeZone: timeZone.trim(),
        status,
        leadTeacherId,
        currentMutoonId,
        completedMutoonIds,
        weeklyThathbeetEnabled: effectiveWeekly,
        weeklyThathbeetNote: weeklyNote.trim() || undefined,
        studyDays: studyDays
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        summary: summary.trim() || 'Independent Mutoon Talibul Ilm cohort.',
        audienceRestriction,
        registrationDeadline: registrationDeadline.trim() || undefined,
        supervisors: supervisors.trim() || undefined,
      });
      setNotice(`Created new cohort ${code.trim()} — ${name.trim()}.`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Cohort Architecture · {batches.length} Configured Batches ·{' '}
            {enrollingBatches.length > 0
              ? `${enrollingBatches.map((b) => b.code).join(', ')} Currently Open for Registration`
              : 'Public Registration Closed'}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Batch Creation &amp; Curriculum Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Open or close registration windows per batch, launch new intakes (e.g. Batch 9), and
            configure each batch&apos;s independent Mutoon, time zone, and Weekly Thathbeet.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Batch / Open New Intake</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {batches.map((batch) => {
          const teacher = teachers.find((t) => t.id === batch.leadTeacherId);
          const currentMatn = mutoon.find((m) => m.id === batch.currentMutoonId);
          const completedNames = batch.completedMutoonIds
            .map((id) => mutoon.find((m) => m.id === id)?.title)
            .filter(Boolean);

          return (
            <Card key={batch.id}>
              <CardHeader
                title={`${batch.code} — ${batch.name}`}
                subtitle={`${batch.level} · Start: ${batch.startDate} · ${batch.timeZone}`}
                action={<StatusBadge status={batch.status} />}
              />

              <div className="mt-4 space-y-4">
                <p className="text-sm text-[#525D56]">{batch.summary}</p>

                <div className="grid grid-cols-2 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 text-xs">
                  <div>
                    <p className="text-[#737B75]">Current Active Matn</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {currentMatn?.title ?? '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Lead Teacher</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {teacher?.fullName ?? 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Enrolled Students</p>
                    <p className="font-mono-tabular font-semibold text-[#173D35] mt-0.5">
                      {batch.studentCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#737B75]">Weekly Thathbeet</p>
                    <p className="font-semibold text-[#202923] mt-0.5">
                      {batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0
                        ? 'Enabled'
                        : 'Inactive (First Matn)'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-medium text-[#737B75]">
                    Completed Mutoon ({completedNames.length}):
                  </p>
                  <p className="text-[#202923]">
                    {completedNames.length > 0
                      ? completedNames.join(', ')
                      : 'None completed yet — Weekly Thathbeet automatically withheld.'}
                  </p>
                  {batch.registrationDeadline && batch.status === 'enrolling' && (
                    <p className="text-[#1E6B4B] font-medium pt-0.5">
                      Registration open until {batch.registrationDeadline}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E7E9E3] flex flex-wrap items-center justify-between gap-2">
                  {batch.status !== 'completed' && (
                    <Button
                      variant={batch.status === 'enrolling' ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => handleToggleRegistrationWindow(batch)}
                    >
                      {batch.status === 'enrolling' ? (
                        <>
                          <DoorClosed className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Close Registration</span>
                        </>
                      ) : (
                        <>
                          <DoorOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Registration</span>
                        </>
                      )}
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => openEditModal(batch)}>
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit Configuration</span>
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBatch ? `Edit Batch ${editingBatch.code}` : 'Create New Batch / Intake'}
        description="Configure enrollment window, audience restriction, curriculum, and conditional Weekly Thathbeet."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Cohort Identity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch Code" htmlFor="b-code" required>
              <Input
                id="b-code"
                value={code}
                disabled={Boolean(editingBatch)}
                onChange={(e) => setCode(e.target.value)}
                placeholder="SN-B09"
              />
            </FieldWrapper>

            <FieldWrapper label="Enrollment & Cohort Status" htmlFor="b-status" required>
              <Select
                id="b-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as Batch['status'])}
              >
                <option value="enrolling">Enrolling (Public Registration Open)</option>
                <option value="active">Active (Registration Closed / Studying)</option>
                <option value="completed">Completed</option>
              </Select>
            </FieldWrapper>
            </div>

          <FieldWrapper label="Batch Name" htmlFor="b-name" required>
            <Input
              id="b-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Mutoon Talib Al-'Ilm Level 1 — Batch 9 (Sisters Only)"
            />
          </FieldWrapper>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Enrollment & Level</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldWrapper label="Audience Rule" htmlFor="b-aud">
              <Select
                id="b-aud"
                value={audienceRestriction}
                onChange={(e) =>
                  setAudienceRestriction(
                    e.target.value as NonNullable<Batch['audienceRestriction']>
                  )
                }
              >
                <option value="sisters_only">Sisters Only</option>
                <option value="brothers_only">Brothers Only</option>
                <option value="open">Open Cohort</option>
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Registration Deadline" htmlFor="b-dl">
              <Input
                id="b-dl"
                type="date"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
              />
            </FieldWrapper>

            <FieldWrapper label="Level" htmlFor="b-level" required>
              <Select
                id="b-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Batch['level'])}
              >
                <option value="Foundational">Foundational</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Supervisors" htmlFor="b-sup">
            <Input
              id="b-sup"
              value={supervisors}
              onChange={(e) => setSupervisors(e.target.value)}
              placeholder="e.g., Ustadha Umm Hudhayfah & Ustadha Umm Abdullah"
            />
          </FieldWrapper>

          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Teaching Configuration</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Cohort Time Zone" htmlFor="b-tz" required>
              <Input
                id="b-tz"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                placeholder="Asia/Karachi (PKT UTC+5)"
              />
            </FieldWrapper>

            <FieldWrapper label="Lead Teacher" htmlFor="b-teacher" required>
              <Select
                id="b-teacher"
                value={leadTeacherId}
                onChange={(e) => setLeadTeacherId(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Current Active Matn" htmlFor="b-cur-matn" required>
            <Select
              id="b-cur-matn"
              value={currentMutoonId}
              onChange={(e) => setCurrentMutoonId(e.target.value)}
            >
              {mutoon.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#202923]">Completed Mutoon History</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
              {mutoon.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 text-xs text-[#202923] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={completedMutoonIds.includes(m.id)}
                    onChange={() => toggleCompletedMatn(m.id)}
                    className="accent-[#173D35]"
                  />
                  <span>{m.title}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-2">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#202923] cursor-pointer">
              <input
                type="checkbox"
                checked={weeklyEnabled && completedMutoonIds.length > 0}
                disabled={completedMutoonIds.length === 0}
                onChange={(e) => setWeeklyEnabled(e.target.checked)}
                className="accent-[#173D35]"
              />
              <span>Enable Weekly Thathbeet (Completed Mutoon Revision)</span>
            </label>
            <p className="text-xs text-[#737B75]">
              {completedMutoonIds.length === 0
                ? 'Requires at least one completed Mutoon text above before Weekly Thathbeet can be activated.'
                : 'Weekly Thathbeet will appear in student schedules, submissions, and batch scoring.'}
            </p>
          </div>

          </section>

          {!editingBatch && (
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">New Cohort Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldWrapper label="Start Date" htmlFor="b-start" required>
                  <Input
                    id="b-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </FieldWrapper>
                <FieldWrapper label="Study Days" htmlFor="b-days">
                  <Input
                    id="b-days"
                    value={studyDays}
                    onChange={(e) => setStudyDays(e.target.value)}
                  />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Batch Summary" htmlFor="b-sum">
                <Textarea
                  id="b-sum"
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe the cohort focus and supervision..."
                />
              </FieldWrapper>
            </section>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editingBatch ? 'Save Batch Configuration' : 'Create Batch'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminBatchesPage() {
  if (!isMock) return <RealAdminBatchesPage />;
  return <MockAdminBatchesPage />;
}
