'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Search,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StudyScheduleEntry } from '@/types/domain';
import { Button } from '@/components/ui/Button';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminSchedules } from '@/hooks/admin/useAdminSchedules';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useAdminPrograms } from '@/hooks/admin/useAdminPrograms';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiScheduleEntry } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function getDayLabel(dateValue: string) {
  if (!dateValue) return '';

  const date = new Date(`${dateValue}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  });
}

interface BatchChoice {
  id: string;
  name: string;
  code: string;
  timeZone: string;
  studyDays: string[];
  programName?: string;
  courseName?: string;
}

function BatchSelection({
  batches,
  selectedBatchId,
  onSelect,
  children,
}: {
  batches: BatchChoice[];
  selectedBatchId: string;
  onSelect: (id: string) => void;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const selectedBatch = batches.find((batch) => batch.id === selectedBatchId);
  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredBatches = batches.filter((batch) =>
    [batch.name, batch.code, batch.programName, batch.courseName]
      .filter((value): value is string => Boolean(value))
      .some((value) => value.toLocaleLowerCase().includes(searchTerm))
  );

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const selectBatch = (id: string) => {
    onSelect(id);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="space-y-3">
      <div ref={rootRef} className="relative max-w-xl">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-controls="schedule-batch-options"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-4 rounded-xl border border-[#D4D8CE] bg-white px-4 py-3 text-left shadow-sm transition hover:border-[#AAB8AE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B]/40"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-[#173D35]">
              {selectedBatch?.name ?? 'Select a batch'}
            </span>
            <span className="mt-0.5 block truncate text-xs text-[#737B75]">
              {selectedBatch
                ? [selectedBatch.code, selectedBatch.programName, selectedBatch.courseName]
                    .filter(Boolean)
                    .join(' · ')
                : 'Choose a batch to view its schedule'}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#525D56] transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[#E1E5DD] bg-white shadow-xl">
            <div className="border-b border-[#E7E9E3] p-2.5">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737B75]"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search batch name or ID"
                  aria-label="Search batches"
                  className="h-10 w-full rounded-lg border border-[#D4D8CE] bg-[#FAF8F2] pl-9 pr-3 text-sm text-[#202923] placeholder:text-[#737B75] focus:border-[#173D35] focus:outline-none focus:ring-2 focus:ring-[#C6A66B]/35"
                />
              </div>
            </div>
            <div
              id="schedule-batch-options"
              role="listbox"
              aria-label="Available batches"
              className="max-h-64 overflow-y-auto p-1.5"
            >
              {filteredBatches.length > 0 ? (
                filteredBatches.map((batch) => {
                  const selected = batch.id === selectedBatchId;
                  return (
                    <button
                      key={batch.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => selectBatch(batch.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                        selected
                          ? 'bg-[#EFF7F3] text-[#173D35]'
                          : 'text-[#202923] hover:bg-[#FAF8F2]'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{batch.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-[#737B75]">
                          {[batch.code, batch.programName, batch.courseName]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </span>
                      {selected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[#173D35]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="px-3 py-6 text-center text-sm text-[#737B75]">
                  No batches match “{search}”.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {selectedBatch && (
        <div className="flex max-w-xl flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[#E7E9E3] bg-[#FAF8F2] px-4 py-3 text-xs text-[#525D56]">
          <span className="font-semibold text-[#202923]">{selectedBatch.name}</span>
          <span>{selectedBatch.code}</span>
          <span>Timezone: {selectedBatch.timeZone}</span>
          <span>Study days: {selectedBatch.studyDays.join(', ') || 'Not set'}</span>
          {(selectedBatch.programName || selectedBatch.courseName) && (
            <span>
              {[selectedBatch.programName, selectedBatch.courseName].filter(Boolean).join(' · ')}
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

// ── Real-mode component ───────────────────────────────────────────────────────
function RealAdminSchedulesPage() {
  const queryClient = useQueryClient();
  const batchesQ = useAdminBatches();
  const mutoonQ = useAdminMutoon();
  const programsQ = useAdminPrograms();
  const batches = batchesQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];
  const programs = programsQ.data ?? [];

  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formBatchId, setFormBatchId] = useState<string>('');
  const [weekNumber, setWeekNumber] = useState('1');
  const [date, setDate] = useState('');
  const [dayLabel, setDayLabel] = useState('');
  const [deadline, setDeadline] = useState('21:00');
  const [dailyPortion, setDailyPortion] = useState('');
  const [newMemPortion, setNewMemPortion] = useState('');
  const [weeklyPortion, setWeeklyPortion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Set initial batch once loaded
  React.useEffect(() => {
    if (batches.length > 0 && !selectedBatchId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedBatchId(batches[0].id);
    }
  }, [batches, selectedBatchId]);

  const schedulesQ = useAdminSchedules(selectedBatchId || undefined);
  const rows: ApiScheduleEntry[] = schedulesQ.data ?? [];

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];

  const openCreateModal = () => {
    setFormBatchId(selectedBatchId || (batches[0]?.id ?? ''));
    setWeeklyPortion('');
    setDayLabel(getDayLabel(date));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !dayLabel.trim() || !dailyPortion.trim() || !newMemPortion.trim()) {
      setFormError('Please fill in date, day, Daily Thathbeet, and New Memorization.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/admin/schedules', {
        method: 'POST',
        body: {
          batchId: formBatchId,
          weekNumber: Number(weekNumber) || 1,
          date,
          dayLabel: dayLabel.trim(),
          submissionDeadline: deadline.trim() || '21:00',
          dailyThathbeetPortion: dailyPortion.trim(),
          newMemorizationPortion: newMemPortion.trim(),
          weeklyThathbeetPortion: weeklyPortion.trim() || null,
          shaykhAudioTitle: '',
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'schedules'] });
      setSelectedBatchId(formBatchId);
      const batch = batches.find((b) => b.id === formBatchId);
      setNotice(`Added schedule entry for ${batch?.code ?? 'batch'} on ${date}.`);
      setDailyPortion('');
      setNewMemPortion('');
      setWeeklyPortion('');
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to create schedule entry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (batchesQ.isLoading) return <QuerySkeleton text="جارٍ تحميل الجداول الدراسية…" />;
  if (batchesQ.error)
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;

  const columns: DataColumn<ApiScheduleEntry>[] = [
    {
      key: 'date',
      header: 'Date & Day',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.dayLabel}</p>
          <p className="text-xs font-mono-tabular text-[#737B75]">
            {row.date} · Week {row.weekNumber}
          </p>
        </div>
      ),
    },
    {
      key: 'daily',
      header: 'Daily Thathbeet',
      render: (row) => <span className="text-[#202923]">{row.dailyThathbeetPortion}</span>,
    },
    {
      key: 'new',
      header: 'New Memorization',
      render: (row) => <span className="text-[#202923]">{row.newMemorizationPortion}</span>,
    },
    {
      key: 'weekly',
      header: 'Weekly Thathbeet',
      render: (row) =>
        row.weeklyThathbeetPortion ? (
          <span className="text-[#173D35] font-medium">{row.weeklyThathbeetPortion}</span>
        ) : (
          <span className="text-xs text-[#737B75]">None assigned</span>
        ),
    },
    {
      key: 'audio',
      header: 'Shaykh Audio',
      render: (row) => <span className="text-xs text-[#525D56]">{row.shaykhAudioTitle}</span>,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular text-xs text-[#202923]">
          {row.submissionDeadline}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Multi-Batch Timetables · Independent Schedules</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Study Schedule Builder
          </h1>
          <p className="text-sm text-[#525D56]">
            Build independent study schedules for every batch with tailored time zones, Daily
            Thathbeet, New Memorization, and conditional Weekly Thathbeet.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add Schedule Entry</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <BatchSelection
        batches={batches.map((batch) => ({
          id: batch.id,
          name: batch.name,
          code: batch.code,
          timeZone: batch.timeZone,
          studyDays: batch.studyDays,
          programName: programs.find((program) => program.id === batch.programId)?.name,
          courseName: mutoon.find((book) => book.id === batch.currentMutoonId)?.title,
        }))}
        selectedBatchId={selectedBatchId}
        onSelect={setSelectedBatchId}
      />

      {schedulesQ.isLoading ? (
        <QuerySkeleton text="جارٍ تحميل الجدول…" />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search portions or Shaykh audio..."
          searchableText={(row) =>
            `${row.dayLabel} ${row.date} ${row.dailyThathbeetPortion} ${row.newMemorizationPortion} ${row.shaykhAudioTitle}`
          }
          emptyTitle="No schedule entries yet for this batch"
          emptyDescription="Add a daily schedule entry above to publish study portions to this cohort."
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Cohort Schedule Entry"
        description="Configure study portions for a specific batch date and time zone."
        size="lg"
      >
        <form onSubmit={(e) => { void handleSubmit(e); }} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Batch &amp; Week</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Batch" htmlFor="as-batch" required>
                <Select
                  id="as-batch"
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

              <FieldWrapper label="Week Number" htmlFor="as-week" required>
                <Input
                  id="as-week"
                  type="number"
                  min={1}
                  value={weekNumber}
                  onChange={(e) => setWeekNumber(e.target.value)}
                />
              </FieldWrapper>
            </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Date &amp; Deadline</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FieldWrapper label="Date" htmlFor="as-date" required>
                <Input
                  id="as-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setDayLabel(getDayLabel(e.target.value));
                  }}
                />
              </FieldWrapper>
              <FieldWrapper label="Day Label" htmlFor="as-day" required>
                <Input
                  id="as-day"
                  value={dayLabel}
                  readOnly
                />
              </FieldWrapper>
              <FieldWrapper label="Deadline" htmlFor="as-dl" required>
                <Input
                  id="as-dl"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </FieldWrapper>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Study Portions</h3>
            <FieldWrapper label="Daily Thathbeet Portion" htmlFor="as-daily" required>
              <Input
                id="as-daily"
                value={dailyPortion}
                onChange={(e) => setDailyPortion(e.target.value)}
                placeholder="e.g., Hadith 14–18"
              />
            </FieldWrapper>

            <FieldWrapper label="New Memorization Portion" htmlFor="as-new" required>
              <Input
                id="as-new"
                value={newMemPortion}
                onChange={(e) => setNewMemPortion(e.target.value)}
                placeholder="e.g., Hadith 19"
              />
            </FieldWrapper>

            <FieldWrapper label="Weekly Thathbeet Portion (Optional)" htmlFor="as-wk">
              <Input
                id="as-wk"
                value={weeklyPortion}
                onChange={(e) => setWeeklyPortion(e.target.value)}
                placeholder="e.g., Nawaaqid Al-Islam (Complete)"
              />
            </FieldWrapper>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              {submitting ? 'Saving…' : 'Save Schedule Entry'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Mock-mode component ──────────────────────────────────────────────────────
function MockAdminSchedulesPage() {
  const { batches, mutoon, schedules, createScheduleEntryMock } = useSabeel();

  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0]?.id ?? 'batch-03');
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [formBatchId, setFormBatchId] = useState<string>(batches[0]?.id ?? 'batch-03');
  const [weekNumber, setWeekNumber] = useState('14');
  const [date, setDate] = useState('2026-12-08');
  const [dayLabel, setDayLabel] = useState('Tuesday');
  const [deadline, setDeadline] = useState('21:00 PKT');
  const [dailyPortion, setDailyPortion] = useState('');
  const [newMemPortion, setNewMemPortion] = useState('');
  const [weeklyPortion, setWeeklyPortion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeBatch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];
  const modalBatch = batches.find((b) => b.id === formBatchId) ?? batches[0];
  const modalWeeklyEligible = Boolean(
    modalBatch && modalBatch.weeklyThathbeetEnabled && modalBatch.completedMutoonIds.length > 0
  );

  const batchSchedules = useMemo(
    () => schedules.filter((s) => s.batchId === selectedBatchId),
    [schedules, selectedBatchId]
  );

  const openCreateModal = () => {
    setFormBatchId(selectedBatchId);
    setDeadline(`21:00 ${activeBatch?.timeZone.split(' ').pop() ?? ''}`);
    setWeeklyPortion('');
    setDayLabel(getDayLabel(date));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !dayLabel.trim() || !dailyPortion.trim() || !newMemPortion.trim()) {
      setFormError('Please fill in date, day, Daily Thathbeet, and New Memorization.');
      return;
    }

    createScheduleEntryMock({
      batchId: formBatchId,
      weekNumber: Number(weekNumber) || 1,
      date,
      dayLabel: dayLabel.trim(),
      submissionDeadline: deadline.trim() || '21:00',
      dailyThathbeetPortion: dailyPortion.trim(),
      newMemorizationPortion: newMemPortion.trim(),
      weeklyThathbeetPortion:
        modalWeeklyEligible && weeklyPortion.trim() ? weeklyPortion.trim() : null,
      shaykhAudioTitle: '',
    });

    setSelectedBatchId(formBatchId);
    setNotice(`Added schedule entry for ${modalBatch?.code ?? 'batch'} on ${date}.`);
    setDailyPortion('');
    setNewMemPortion('');
    setWeeklyPortion('');
    setModalOpen(false);
  };

  const columns: DataColumn<StudyScheduleEntry>[] = [
    {
      key: 'date',
      header: 'Date & Day',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.dayLabel}</p>
          <p className="text-xs font-mono-tabular text-[#737B75]">
            {row.date} · Week {row.weekNumber}
          </p>
        </div>
      ),
    },
    {
      key: 'daily',
      header: 'Daily Thathbeet',
      render: (row) => <span className="text-[#202923]">{row.dailyThathbeetPortion}</span>,
    },
    {
      key: 'new',
      header: 'New Memorization',
      render: (row) => <span className="text-[#202923]">{row.newMemorizationPortion}</span>,
    },
    {
      key: 'weekly',
      header: 'Weekly Thathbeet',
      render: (row) =>
        row.weeklyThathbeetPortion ? (
          <span className="text-[#173D35] font-medium">{row.weeklyThathbeetPortion}</span>
        ) : (
          <span className="text-xs text-[#737B75]">None assigned</span>
        ),
    },
    {
      key: 'audio',
      header: 'Shaykh Audio',
      render: (row) => <span className="text-xs text-[#525D56]">{row.shaykhAudioTitle}</span>,
    },
    {
      key: 'deadline',
      header: 'Deadline',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular text-xs text-[#202923]">
          {row.submissionDeadline}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Multi-Batch Timetables · Independent Schedules
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Study Schedule Builder
          </h1>
          <p className="text-sm text-[#525D56]">
            Build independent study schedules for every batch with tailored time zones, Daily
            Thathbeet, New Memorization, and conditional Weekly Thathbeet.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Add Schedule Entry</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <BatchSelection
        batches={batches.map((batch) => ({
          id: batch.id,
          name: batch.name,
          code: batch.code,
          timeZone: batch.timeZone,
          studyDays: batch.studyDays,
          courseName: mutoon.find((book) => book.id === batch.currentMutoonId)?.title,
        }))}
        selectedBatchId={selectedBatchId}
        onSelect={setSelectedBatchId}
      >
        {activeBatch && (
          <div className="flex items-start gap-3 text-xs text-[#525D56]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#173D35]" aria-hidden="true" />
            <p>
              {activeBatch.weeklyThathbeetEnabled
                ? activeBatch.weeklyThathbeetNote
                : 'Weekly Thathbeet is hidden for this cohort until a prior Mutoon book is completed.'}
            </p>
          </div>
        )}
      </BatchSelection>

      <DataTable
        data={batchSchedules}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search portions or Shaykh audio..."
        searchableText={(row) =>
          `${row.dayLabel} ${row.date} ${row.dailyThathbeetPortion} ${row.newMemorizationPortion} ${row.shaykhAudioTitle}`
        }
        emptyTitle="No schedule entries yet for this batch"
        emptyDescription="Add a daily schedule entry above to publish study portions to this cohort."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Cohort Schedule Entry"
        description="Configure study portions for a specific batch date and time zone."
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
            <h3 className="text-sm font-semibold text-[#202923]">Batch &amp; Week</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="as-batch" required>
              <Select
                id="as-batch"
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

            <FieldWrapper label="Week Number" htmlFor="as-week" required>
              <Input
                id="as-week"
                type="number"
                min={1}
                value={weekNumber}
                onChange={(e) => setWeekNumber(e.target.value)}
              />
            </FieldWrapper>
          </div>
          </section>

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Date &amp; Deadline</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Date" htmlFor="as-date" required>
              <Input
                id="as-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setDayLabel(getDayLabel(e.target.value));
                }}
              />
            </FieldWrapper>
            <FieldWrapper label="Day Label" htmlFor="as-day" required>
              <Input
                id="as-day"
                value={dayLabel}
                readOnly
              />
            </FieldWrapper>
            <FieldWrapper label="Deadline" htmlFor="as-dl" required>
              <Input
                id="as-dl"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </FieldWrapper>
          </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Study Portions</h3>
          <FieldWrapper label="Daily Thathbeet Portion" htmlFor="as-daily" required>
            <Input
              id="as-daily"
              value={dailyPortion}
              onChange={(e) => setDailyPortion(e.target.value)}
              placeholder="e.g., Hadith 14–18"
            />
          </FieldWrapper>

          <FieldWrapper label="New Memorization Portion" htmlFor="as-new" required>
            <Input
              id="as-new"
              value={newMemPortion}
              onChange={(e) => setNewMemPortion(e.target.value)}
              placeholder="e.g., Hadith 19"
            />
          </FieldWrapper>

          {modalWeeklyEligible && (
            <FieldWrapper label="Weekly Thathbeet Portion (Optional)" htmlFor="as-wk">
              <Input
                id="as-wk"
                value={weeklyPortion}
                onChange={(e) => setWeeklyPortion(e.target.value)}
                placeholder="e.g., Nawaaqid Al-Islam (Complete)"
              />
            </FieldWrapper>
          )}
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Schedule Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminSchedulesPage() {
  if (!isMock) return <RealAdminSchedulesPage />;
  return <MockAdminSchedulesPage />;
}
