'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, CalendarPlus, CheckCircle2, Info } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StudyScheduleEntry } from '@/types/domain';
import { Button } from '@/components/ui/Button';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';

export default function TeacherSchedulesPage() {
  const { activeTeacher, batches, schedules, createScheduleEntryMock } = useSabeel();

  const assignedBatches = useMemo(
    () => batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id)),
    [batches, activeTeacher.assignedBatchIds]
  );

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    assignedBatches[0]?.id ?? 'batch-03'
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [formBatchId, setFormBatchId] = useState<string>(
    assignedBatches[0]?.id ?? 'batch-03'
  );
  const [formWeekNumber, setFormWeekNumber] = useState('14');
  const [formDate, setFormDate] = useState('2026-12-07');
  const [formDayLabel, setFormDayLabel] = useState('Monday');
  const [formDeadline, setFormDeadline] = useState('21:00 AST');
  const [formDaily, setFormDaily] = useState('');
  const [formNewMem, setFormNewMem] = useState('');
  const [formWeekly, setFormWeekly] = useState('');
  const [formShaykhAudio, setFormShaykhAudio] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeBatch =
    assignedBatches.find((b) => b.id === selectedBatchId) ?? assignedBatches[0];

  const modalBatch =
    assignedBatches.find((b) => b.id === formBatchId) ?? assignedBatches[0];

  const modalBatchWeeklyEligible = Boolean(
    modalBatch && modalBatch.weeklyThathbeetEnabled && modalBatch.completedMutoonIds.length > 0
  );

  const batchSchedules = useMemo(
    () => schedules.filter((s) => s.batchId === selectedBatchId),
    [schedules, selectedBatchId]
  );

  const handleOpenModal = () => {
    setFormBatchId(selectedBatchId);
    setFormDeadline(selectedBatchId === 'batch-04' ? '21:00 GMT' : '21:00 AST');
    setFormWeekNumber(selectedBatchId === 'batch-04' ? '3' : '14');
    setFormWeekly('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleModalBatchChange = (nextBatchId: string) => {
    setFormBatchId(nextBatchId);
    setFormDeadline(nextBatchId === 'batch-04' ? '21:00 GMT' : '21:00 AST');
    setFormWeekNumber(nextBatchId === 'batch-04' ? '3' : '14');
    setFormWeekly('');
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formDate.trim() ||
      !formDayLabel.trim() ||
      !formDaily.trim() ||
      !formNewMem.trim() ||
      !formShaykhAudio.trim()
    ) {
      setFormError(
        'Please complete the date, day label, Daily Thathbeet, New Memorization, and Shaykh audio title.'
      );
      return;
    }

    createScheduleEntryMock({
      batchId: formBatchId,
      weekNumber: Number(formWeekNumber) || 1,
      date: formDate.trim(),
      dayLabel: formDayLabel.trim(),
      submissionDeadline: formDeadline.trim() || '21:00',
      dailyThathbeetPortion: formDaily.trim(),
      newMemorizationPortion: formNewMem.trim(),
      weeklyThathbeetPortion:
        modalBatchWeeklyEligible && formWeekly.trim() ? formWeekly.trim() : null,
      shaykhAudioTitle: formShaykhAudio.trim(),
    });

    setSelectedBatchId(formBatchId);
    setSavedNotice(
      `Added ${formDayLabel.trim()} (${formDate.trim()}) schedule entry for ${modalBatch?.code ?? ''}.`
    );
    setFormDaily('');
    setFormNewMem('');
    setFormWeekly('');
    setFormShaykhAudio('');
    setFormError(null);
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
      key: 'new_mem',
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
            Cohort Timetable · Batch-Specific Time Zones
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Batch-Specific Study Schedules
          </h1>
          <p className="text-sm text-[#525D56]">
            Maintain daily Thathbeet, new memorization, and conditional weekly revision timetables
            aligned with each cohort&apos;s level and time zone.
          </p>
        </div>

        <Button onClick={handleOpenModal}>
          <CalendarPlus className="w-4 h-4" />
          <span>Add Schedule Entry</span>
        </Button>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {assignedBatches.map((batch) => (
          <button
            key={batch.id}
            type="button"
            onClick={() => setSelectedBatchId(batch.id)}
            className={`px-4 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
              selectedBatchId === batch.id
                ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                : 'bg-[#FFFFFF] text-[#202923] border-[#E7E9E3] hover:bg-[#FAF8F2]'
            }`}
          >
            <p className="text-xs font-mono-tabular opacity-85">
              {batch.code} · {batch.timeZone}
            </p>
            <p className="text-sm font-semibold">{batch.name}</p>
          </button>
        ))}
      </div>

      {activeBatch && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 flex items-start gap-3 text-xs text-[#525D56]">
          <Info className="w-4 h-4 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium text-[#202923]">
              {activeBatch.code} Study Days: {activeBatch.studyDays.join(', ')} · Cohort Time
              Zone: {activeBatch.timeZone}
            </p>
            <p>
              {activeBatch.weeklyThathbeetEnabled
                ? activeBatch.weeklyThathbeetNote
                : 'Weekly Thathbeet is omitted from this batch schedule until the first Mutoon book is completed.'}
            </p>
          </div>
        </div>
      )}

      <DataTable
        data={batchSchedules}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search portions or Shaykh audio..."
        searchableText={(row) =>
          `${row.dayLabel} ${row.date} ${row.dailyThathbeetPortion} ${row.newMemorizationPortion} ${row.weeklyThathbeetPortion ?? ''} ${row.shaykhAudioTitle}`
        }
        emptyTitle="No schedule entries yet for this batch"
        emptyDescription="Add a daily schedule entry above to publish study portions to students."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Study Schedule Entry"
        description="Publish daily Thathbeet, new memorization, and Shaykh audio assignments for a cohort."
      >
        <form onSubmit={handleCreateSchedule} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="sched-batch" required>
              <Select
                id="sched-batch"
                value={formBatchId}
                onChange={(e) => handleModalBatchChange(e.target.value)}
              >
                {assignedBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.level}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Week Number" htmlFor="sched-week" required>
              <Input
                id="sched-week"
                type="number"
                min={1}
                value={formWeekNumber}
                onChange={(e) => setFormWeekNumber(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper label="Date" htmlFor="sched-date" required>
              <Input
                id="sched-date"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </FieldWrapper>

            <FieldWrapper label="Day Label" htmlFor="sched-day" required>
              <Input
                id="sched-day"
                value={formDayLabel}
                onChange={(e) => setFormDayLabel(e.target.value)}
                placeholder="Monday"
              />
            </FieldWrapper>

            <FieldWrapper
              label="Deadline"
              htmlFor="sched-deadline"
              hint={modalBatch?.timeZone}
              required
            >
              <Input
                id="sched-deadline"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                placeholder="21:00 AST"
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Daily Thathbeet Portion" htmlFor="sched-daily" required>
            <Input
              id="sched-daily"
              value={formDaily}
              onChange={(e) => setFormDaily(e.target.value)}
              placeholder="e.g., Hadith 14–18"
            />
          </FieldWrapper>

          <FieldWrapper label="New Memorization Portion" htmlFor="sched-new" required>
            <Input
              id="sched-new"
              value={formNewMem}
              onChange={(e) => setFormNewMem(e.target.value)}
              placeholder="e.g., Hadith 19"
            />
          </FieldWrapper>

          {modalBatchWeeklyEligible ? (
            <FieldWrapper
              label="Weekly Thathbeet Portion (Optional)"
              htmlFor="sched-weekly"
              hint="Assign only on designated revision days for completed Mutoon."
            >
              <Input
                id="sched-weekly"
                value={formWeekly}
                onChange={(e) => setFormWeekly(e.target.value)}
                placeholder="e.g., Nawaaqid Al-Islam (Complete Text)"
              />
            </FieldWrapper>
          ) : (
            <div className="text-xs text-[#525D56] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5">
              Weekly Thathbeet is not available for{' '}
              <strong className="text-[#202923]">{modalBatch?.code}</strong> until the batch
              completes its first Mutoon book.
            </div>
          )}

          <FieldWrapper label="Shaykh Audio Explanation Title" htmlFor="sched-audio" required>
            <Input
              id="sched-audio"
              value={formShaykhAudio}
              onChange={(e) => setFormShaykhAudio(e.target.value)}
              placeholder="e.g., Sharh Hadith 19 — Guarding the Limits of Allah"
            />
          </FieldWrapper>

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
              Save Schedule Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
