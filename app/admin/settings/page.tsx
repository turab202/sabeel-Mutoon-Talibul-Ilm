'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Save, ShieldCheck, Sliders } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { useAdminSettings } from '@/hooks/admin/useAdminSettings';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiSettingsRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminSettingsPage() {
  const settingsQ = useAdminSettings();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<ApiSettingsRow | null>(null);
  const liveForm = form ?? settingsQ.data ?? null;

  if (settingsQ.isLoading) {
    return <QuerySkeleton text="Loading platform settings…" variant="form" />;
  }
  if (settingsQ.error) {
    return <QueryError error={settingsQ.error} onRetry={() => void settingsQ.refetch()} />;
  }
  if (!liveForm) {
    return <QuerySkeleton text="Loading platform settings…" />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveForm) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: {
          programName: liveForm.programName,
          weeklyThathbeetDefaultEnabled: liveForm.weeklyThathbeetDefaultEnabled,
          defaultExamPassPercentage: liveForm.defaultExamPassPercentage,
          defaultMaxRecitalSessions: liveForm.defaultMaxRecitalSessions,
          allowStudentAudioUpload: liveForm.allowStudentAudioUpload,
          requirePrivacyAcknowledgment: liveForm.requirePrivacyAcknowledgment,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      setNotice('Saved global Sabeelun Najaah platform defaults.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSubmitting(false);
    }
  };

  const patch = (update: Partial<ApiSettingsRow>) =>
    setForm((prev) => ({ ...(prev ?? settingsQ.data!), ...update }));

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Governance &amp; Assessment Configuration</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Platform Settings
        </h1>
        <p className="text-sm text-[#525D56]">
          Configure global program defaults applied to newly created cohorts.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <Card>
        <CardHeader
          title="Global Program Defaults"
          subtitle="Default assessment thresholds and privacy covenants applied to newly created cohorts"
          action={<ShieldCheck className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
        />

        <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldWrapper label="Program Display Name" htmlFor="ps-name">
              <Input
                id="ps-name"
                value={liveForm.programName}
                onChange={(e) => patch({ programName: e.target.value })}
              />
            </FieldWrapper>
            <FieldWrapper label="Default Exam Pass %" htmlFor="ps-pass">
              <Input
                id="ps-pass"
                type="number"
                min={1}
                max={100}
                value={liveForm.defaultExamPassPercentage}
                onChange={(e) =>
                  patch({ defaultExamPassPercentage: Number(e.target.value) || 70 })
                }
              />
            </FieldWrapper>
            <FieldWrapper label="Default Max Recital Sessions" htmlFor="ps-rec">
              <Input
                id="ps-rec"
                type="number"
                min={1}
                value={liveForm.defaultMaxRecitalSessions}
                onChange={(e) =>
                  patch({ defaultMaxRecitalSessions: Number(e.target.value) || 8 })
                }
              />
            </FieldWrapper>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm text-[#202923]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={liveForm.allowStudentAudioUpload}
                onChange={(e) => patch({ allowStudentAudioUpload: e.target.checked })}
                className="accent-[#173D35]"
              />
              <span>Allow Student Audio File Upload Alongside In-Browser Recording</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={liveForm.requirePrivacyAcknowledgment}
                onChange={(e) => patch({ requirePrivacyAcknowledgment: e.target.checked })}
                className="accent-[#173D35]"
              />
              <span>Require Sisters Privacy Covenant on Registration</span>
            </label>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-[#E7E9E3]">
            <Button type="submit" variant="secondary" size="sm" loading={submitting} disabled={submitting}>
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Platform Defaults</span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';
import { BatchScoringConfig, PlatformSettings } from '@/types/domain';

function MockAdminSettingsPage() {
  const {
    batches,
    scoringConfigs,
    platformSettings,
    updateBatchScoringConfigMock,
    updatePlatformSettingsMock,
  } = useSabeel();

  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id ?? 'batch-03');
  const [notice, setNotice] = useState<string | null>(null);

  // Platform settings draft state
  const [settingsForm, setSettingsForm] = useState<PlatformSettings>(platformSettings);

  // Per-batch scoring config draft state mapped by batchId
  const initialConfig = useMemo<BatchScoringConfig>(
    () =>
      scoringConfigs.find((c) => c.batchId === selectedBatchId) ?? {
        batchId: selectedBatchId,
        useThathbeet: true,
        maxThathbeet: 20,
        useNewMemorization: true,
        maxNewMemorization: 20,
        useLiveRecital: true,
        maxLiveRecital: 20,
        maxRecitalSessions: 8,
        useWeeklyThathbeet: false,
        maxWeeklyThathbeet: 10,
        useWrittenExam: true,
        maxWrittenExam: 20,
        useOralExam: true,
        maxOralExam: 10,
        examPassPercentage: 70,
      },
    [scoringConfigs, selectedBatchId]
  );

  const [configForm, setConfigForm] = useState<BatchScoringConfig>(initialConfig);

  const handleBatchSwitch = (nextBatchId: string) => {
    setSelectedBatchId(nextBatchId);
    const nextCfg = scoringConfigs.find((c) => c.batchId === nextBatchId) ?? {
      batchId: nextBatchId,
      useThathbeet: true,
      maxThathbeet: 20,
      useNewMemorization: true,
      maxNewMemorization: 20,
      useLiveRecital: true,
      maxLiveRecital: 20,
      maxRecitalSessions: settingsForm.defaultMaxRecitalSessions,
      useWeeklyThathbeet: false,
      maxWeeklyThathbeet: 10,
      useWrittenExam: true,
      maxWrittenExam: 20,
      useOralExam: true,
      maxOralExam: 10,
      examPassPercentage: settingsForm.defaultExamPassPercentage,
    };
    setConfigForm(nextCfg);
  };

  const handleSavePlatformSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettingsMock(settingsForm);
    setNotice('Saved global Sabeelun Najaah platform defaults.');
  };

  const handleSaveBatchConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateBatchScoringConfigMock(configForm);
    const batch = batches.find((b) => b.id === configForm.batchId);
    setNotice(`Updated scoring rules & exam passing threshold for ${batch?.code ?? 'batch'}.`);
  };

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);

  const totalConfiguredMarks =
    (configForm.useThathbeet ? configForm.maxThathbeet : 0) +
    (configForm.useNewMemorization ? configForm.maxNewMemorization : 0) +
    (configForm.useLiveRecital ? configForm.maxLiveRecital : 0) +
    (configForm.useWeeklyThathbeet ? configForm.maxWeeklyThathbeet : 0) +
    (configForm.useWrittenExam ? configForm.maxWrittenExam : 0) +
    (configForm.useOralExam ? configForm.maxOralExam : 0);

  const combinedExamMax =
    (configForm.useWrittenExam ? configForm.maxWrittenExam : 0) +
    (configForm.useOralExam ? configForm.maxOralExam : 0);

  const requiredExamPassScore = Number(
    ((combinedExamMax * configForm.examPassPercentage) / 100).toFixed(1)
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Governance &amp; Assessment Configuration
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Platform Settings &amp; Configurable Scoring Rules
        </h1>
        <p className="text-sm text-[#525D56]">
          Configure per-batch coursework categories, maximum marks, Live Recital session caps,
          conditional Weekly Thathbeet scoring, and the combined oral + written exam passing rule.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Per-Batch Configurable Scoring Rules */}
      <Card>
        <CardHeader
          title="Per-Batch Scoring & Assessment Structure"
          subtitle="Adjust which components apply to each batch, maximum marks, and the combined exam passing threshold"
          action={<Sliders className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
        />

        <form onSubmit={handleSaveBatchConfig} className="mt-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E7E9E3]">
            <div className="flex flex-wrap items-center gap-2">
              {batches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleBatchSwitch(b.id)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    selectedBatchId === b.id
                      ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                      : 'bg-[#FAF8F2] text-[#202923] border-[#E7E9E3] hover:bg-[#EFECE0]'
                  }`}
                >
                  {b.code} — {b.level}
                </button>
              ))}
            </div>

            <div className="text-xs font-mono-tabular text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2">
              Total Max: <strong>{totalConfiguredMarks}</strong> pts · Exam Pass:{' '}
              <strong>
                {requiredExamPassScore}/{combinedExamMax} ({configForm.examPassPercentage}%)
              </strong>
            </div>
          </div>

          {selectedBatch && (
            <p className="text-xs text-[#737B75]">
              Configuring: <strong className="text-[#202923]">{selectedBatch.name}</strong> ·
              Completed Mutoon: {selectedBatch.completedMutoonIds.length}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Daily Thathbeet */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useThathbeet}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useThathbeet: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include Daily Thathbeet</span>
              </label>
              <FieldWrapper label="Max Thathbeet Marks" htmlFor="sc-th">
                <Input
                  id="sc-th"
                  type="number"
                  min={0}
                  disabled={!configForm.useThathbeet}
                  value={configForm.maxThathbeet}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, maxThathbeet: Number(e.target.value) || 0 })
                  }
                />
              </FieldWrapper>
            </div>

            {/* New Memorization */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useNewMemorization}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useNewMemorization: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include New Memorization</span>
              </label>
              <FieldWrapper label="Max New Memorization Marks" htmlFor="sc-nm">
                <Input
                  id="sc-nm"
                  type="number"
                  min={0}
                  disabled={!configForm.useNewMemorization}
                  value={configForm.maxNewMemorization}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      maxNewMemorization: Number(e.target.value) || 0,
                    })
                  }
                />
              </FieldWrapper>
            </div>

            {/* Live Recital */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useLiveRecital}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useLiveRecital: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include Live Recital</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <FieldWrapper label="Max Marks" htmlFor="sc-lr">
                  <Input
                    id="sc-lr"
                    type="number"
                    min={0}
                    disabled={!configForm.useLiveRecital}
                    value={configForm.maxLiveRecital}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        maxLiveRecital: Number(e.target.value) || 0,
                      })
                    }
                  />
                </FieldWrapper>
                <FieldWrapper label="Session Cap" htmlFor="sc-lrs">
                  <Input
                    id="sc-lrs"
                    type="number"
                    min={1}
                    disabled={!configForm.useLiveRecital}
                    value={configForm.maxRecitalSessions}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        maxRecitalSessions: Number(e.target.value) || 1,
                      })
                    }
                  />
                </FieldWrapper>
              </div>
            </div>

            {/* Weekly Thathbeet */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useWeeklyThathbeet}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useWeeklyThathbeet: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include Weekly Thathbeet</span>
              </label>
              <FieldWrapper label="Max Weekly Thathbeet Marks" htmlFor="sc-wt">
                <Input
                  id="sc-wt"
                  type="number"
                  min={0}
                  disabled={!configForm.useWeeklyThathbeet}
                  value={configForm.maxWeeklyThathbeet}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      maxWeeklyThathbeet: Number(e.target.value) || 0,
                    })
                  }
                />
              </FieldWrapper>
            </div>

            {/* Written Exam */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useWrittenExam}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useWrittenExam: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include Written Exam</span>
              </label>
              <FieldWrapper label="Max Written Exam Marks" htmlFor="sc-wr">
                <Input
                  id="sc-wr"
                  type="number"
                  min={0}
                  disabled={!configForm.useWrittenExam}
                  value={configForm.maxWrittenExam}
                  onChange={(e) =>
                    setConfigForm({
                      ...configForm,
                      maxWrittenExam: Number(e.target.value) || 0,
                    })
                  }
                />
              </FieldWrapper>
            </div>

            {/* Oral Exam + Pass % */}
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[#202923] cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.useOralExam}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, useOralExam: e.target.checked })
                  }
                  className="accent-[#173D35]"
                />
                <span>Include Oral Exam</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <FieldWrapper label="Max Oral" htmlFor="sc-or">
                  <Input
                    id="sc-or"
                    type="number"
                    min={0}
                    disabled={!configForm.useOralExam}
                    value={configForm.maxOralExam}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        maxOralExam: Number(e.target.value) || 0,
                      })
                    }
                  />
                </FieldWrapper>
                <FieldWrapper label="Pass %" htmlFor="sc-pct">
                  <Input
                    id="sc-pct"
                    type="number"
                    min={1}
                    max={100}
                    value={configForm.examPassPercentage}
                    onChange={(e) =>
                      setConfigForm({
                        ...configForm,
                        examPassPercentage: Number(e.target.value) || 70,
                      })
                    }
                  />
                </FieldWrapper>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-[#E7E9E3]">
            <Button type="submit" size="sm">
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save {selectedBatch?.code ?? 'Batch'} Scoring Rules</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Global Program Governance */}
      <Card>
        <CardHeader
          title="Global Program Defaults"
          subtitle="Default assessment thresholds and privacy covenants applied to newly created cohorts"
          action={<ShieldCheck className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
        />

        <form onSubmit={handleSavePlatformSettings} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldWrapper label="Program Display Name" htmlFor="ps-name">
              <Input
                id="ps-name"
                value={settingsForm.programName}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, programName: e.target.value })
                }
              />
            </FieldWrapper>
            <FieldWrapper label="Default Exam Pass %" htmlFor="ps-pass">
              <Input
                id="ps-pass"
                type="number"
                min={1}
                max={100}
                value={settingsForm.defaultExamPassPercentage}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    defaultExamPassPercentage: Number(e.target.value) || 70,
                  })
                }
              />
            </FieldWrapper>
            <FieldWrapper label="Default Max Recital Sessions" htmlFor="ps-rec">
              <Input
                id="ps-rec"
                type="number"
                min={1}
                value={settingsForm.defaultMaxRecitalSessions}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    defaultMaxRecitalSessions: Number(e.target.value) || 8,
                  })
                }
              />
            </FieldWrapper>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm text-[#202923]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.allowStudentAudioUpload}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    allowStudentAudioUpload: e.target.checked,
                  })
                }
                className="accent-[#173D35]"
              />
              <span>Allow Student Audio File Upload Alongside In-Browser Recording</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.requirePrivacyAcknowledgment}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    requirePrivacyAcknowledgment: e.target.checked,
                  })
                }
                className="accent-[#173D35]"
              />
              <span>Require Sisters Privacy Covenant on Registration</span>
            </label>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-[#E7E9E3]">
            <Button type="submit" variant="secondary" size="sm">
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Platform Defaults</span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function AdminSettingsPage() {
  if (!isMock) return <RealAdminSettingsPage />;
  return <MockAdminSettingsPage />;
}
