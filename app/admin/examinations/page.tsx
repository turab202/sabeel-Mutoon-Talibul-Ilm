'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Video,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Examination, ExaminationType } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';

export default function AdminExaminationsPage() {
  const {
    batches,
    mutoon,
    examinations,
    createExaminationMock,
    gradeExaminationMock,
  } = useSabeel();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | ExaminationType>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newBatchId, setNewBatchId] = useState(batches[0]?.id ?? 'batch-03');
  const [newMutoonId, setNewMutoonId] = useState(
    batches[0]?.currentMutoonId ?? mutoon[0]?.id ?? ''
  );
  const [newType, setNewType] = useState<ExaminationType>('oral');
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-20');
  const [newSlot, setNewSlot] = useState('17:00 – 17:30 PKT');
  const [newZoom, setNewZoom] = useState('');
  const [newFormUrl, setNewFormUrl] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const [gradingExam, setGradingExam] = useState<Examination | null>(null);
  const [scoreLabel, setScoreLabel] = useState('');
  const [teacherFeedback, setTeacherFeedback] = useState('');

  const filtered = useMemo(() => {
    return examinations.filter((e) => {
      if (batchFilter !== 'all' && e.batchId !== batchFilter) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      return true;
    });
  }, [examinations, batchFilter, typeFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate || !newSlot.trim()) {
      setCreateError('Please enter exam title, scheduled date, and time window.');
      return;
    }
    if (newType === 'oral' && !newZoom.trim()) {
      setCreateError('Please enter the existing Zoom room link for the oral exam.');
      return;
    }
    if (newType === 'written' && !newFormUrl.trim()) {
      setCreateError('Please enter the Google Form URL for the written exam.');
      return;
    }

    const result = createExaminationMock({
      batchId: newBatchId,
      mutoonId: newMutoonId,
      title: newTitle.trim(),
      type: newType,
      scheduledDate: newDate,
      timeSlot: newSlot.trim(),
      zoomLink: newType === 'oral' ? newZoom.trim() : undefined,
      googleFormUrl: newType === 'written' ? newFormUrl.trim() : undefined,
    });
    if (!result.ok) {
      setCreateError(
        result.error ?? 'Unable to schedule exam due to end-of-book assessment limits.'
      );
      return;
    }
    setNotice(`Scheduled end-of-book ${newType} exam "${newTitle.trim()}".`);
    setNewTitle('');
    setCreateError(null);
    setCreateOpen(false);
  };

  const selectedFormBatch = batches.find((b) => b.id === newBatchId);
  const existingWritten = examinations.some(
    (e) => e.batchId === newBatchId && e.mutoonId === newMutoonId && e.type === 'written'
  );
  const existingOral = examinations.some(
    (e) => e.batchId === newBatchId && e.mutoonId === newMutoonId && e.type === 'oral'
  );
  const isSelectedMutoonCompleted = Boolean(
    selectedFormBatch?.completedMutoonIds.includes(newMutoonId)
  );

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingExam || !scoreLabel.trim()) return;
    gradeExaminationMock({
      examId: gradingExam.id,
      scoreLabel: scoreLabel.trim(),
      teacherFeedback: teacherFeedback.trim() || 'Graded by Sabeelun Najaah Examination Board.',
    });
    setNotice(`Recorded score (${scoreLabel.trim()}) for "${gradingExam.title}".`);
    setGradingExam(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Program Examinations · Written (20) &amp; Oral (10) · 70% Combined Passing Rule
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Examination Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Schedule Zoom oral evaluations and Google Form written exams across all batches, and
            record graded evaluation commentary.
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Schedule Exam</span>
        </Button>
      </div>

      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>
          <strong className="text-[#173D35]">End-of-Book Exam Policy:</strong> Only{' '}
          <strong className="text-[#202923]">1 Written Exam (/20)</strong> and{' '}
          <strong className="text-[#202923]">1 Oral Exam (/10)</strong> are scheduled when a Mutoon
          book is completed.
        </span>
        <span className="text-[#737B75]">
          Completed courses do not have exams — students submit full-book recordings in Weekly
          Thathbeet.
        </span>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter examinations by batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.level}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            {(
              [
                { id: 'all', label: 'All Types' },
                { id: 'oral', label: 'Oral (Zoom /10)' },
                { id: 'written', label: 'Written (Form /20)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs text-[#737B75] font-mono-tabular">
          {filtered.length} examination(s)
        </span>
      </div>

      <div className="space-y-4">
        {filtered.map((exam) => {
          const batch = batches.find((b) => b.id === exam.batchId);
          const matn = mutoon.find((m) => m.id === exam.mutoonId);

          return (
            <Card key={exam.id}>
              <CardHeader
                title={exam.title}
                subtitle={`${batch?.code ?? ''} · ${matn?.title ?? ''} · ${
                  exam.type === 'oral' ? 'Oral Assessment' : 'Written Assessment'
                }`}
                action={<StatusBadge status={exam.availabilityStatus} />}
              />

              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
                  <div>
                    <p className="text-xs text-[#737B75]">Date</p>
                    <p className="font-mono-tabular font-medium text-[#202923]">
                      {exam.scheduledDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737B75]">Time Window</p>
                    <p className="font-medium text-[#202923]">
                      {exam.timeSlot} ({exam.timeZone})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#737B75]">Recorded Score</p>
                    <p className="font-medium text-[#173D35]">
                      {exam.scoreLabel ?? 'Awaiting evaluation'}
                    </p>
                  </div>
                </div>

                {exam.teacherFeedback && (
                  <p className="text-xs text-[#525D56] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
                    <strong className="text-[#173D35]">Feedback:</strong> {exam.teacherFeedback}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {exam.zoomLink && (
                      <a
                        href={exam.zoomLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2]"
                      >
                        <Video className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                        <span>Zoom Room</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    {exam.googleFormUrl && (
                      <a
                        href={exam.googleFormUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2]"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                        <span>Google Form</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setGradingExam(exam);
                      setScoreLabel(exam.scoreLabel ?? (exam.type === 'oral' ? '9 / 10' : '18 / 20'));
                      setTeacherFeedback(exam.teacherFeedback ?? '');
                    }}
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Record / Update Score</span>
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Examination"
        description="Publish an Oral (Zoom) or Written (Google Form) exam to a cohort."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {createError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{createError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="ae-batch" required>
              <Select
                id="ae-batch"
                value={newBatchId}
                onChange={(e) => {
                  const id = e.target.value;
                  setNewBatchId(id);
                  const b = batches.find((item) => item.id === id);
                  if (b) setNewMutoonId(b.currentMutoonId);
                }}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.level}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Format" htmlFor="ae-type" required>
              <Select
                id="ae-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as ExaminationType)}
              >
                <option value="oral">Oral Exam (Zoom)</option>
                <option value="written">Written Exam (Google Form)</option>
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper
            label="Mutoon Assessed (Active Book Only)"
            htmlFor="ae-matn"
            hint="Completed Mutoon courses do not have exams — full-book Weekly Thathbeet recordings apply instead."
            required
          >
            <Select
              id="ae-matn"
              value={newMutoonId}
              onChange={(e) => setNewMutoonId(e.target.value)}
            >
              {mutoon.map((m) => {
                const isDone = selectedFormBatch?.completedMutoonIds.includes(m.id);
                return (
                  <option key={m.id} value={m.id} disabled={Boolean(isDone)}>
                    {m.title}
                    {isDone ? ' — Completed (Weekly Thathbeet Only, No Exam)' : ''}
                  </option>
                );
              })}
            </Select>
          </FieldWrapper>

          <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] px-3.5 py-2.5 text-xs text-[#525D56]">
            {isSelectedMutoonCompleted ? (
              <span className="text-[#B42318] font-medium">
                Completed course selected — exams are disabled for completed Mutoon books.
              </span>
            ) : (
              <span>
                Book Exam Quota ({selectedFormBatch?.code}):{' '}
                <strong className="text-[#202923]">
                  Written {existingWritten ? '1/1 Scheduled' : '0/1 Available'}
                </strong>{' '}
                ·{' '}
                <strong className="text-[#202923]">
                  Oral {existingOral ? '1/1 Scheduled' : '0/1 Available'}
                </strong>
              </span>
            )}
          </div>

          <FieldWrapper label="Examination Title" htmlFor="ae-title" required>
            <Input
              id="ae-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Written Exam — Al-Qawaa'id Al-Arba' (/20)"
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Date" htmlFor="ae-date" required>
              <Input
                id="ae-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Time Slot" htmlFor="ae-slot" required>
              <Input
                id="ae-slot"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
              />
            </FieldWrapper>
          </div>

          {newType === 'oral' ? (
            <FieldWrapper label="Zoom Meeting Link" htmlFor="ae-zoom" required>
              <Input
                id="ae-zoom"
                type="url"
                value={newZoom}
                onChange={(e) => setNewZoom(e.target.value)}
                placeholder="https://zoom.us/j/..."
              />
            </FieldWrapper>
          ) : (
            <FieldWrapper label="Google Form URL" htmlFor="ae-form" required>
              <Input
                id="ae-form"
                type="url"
                value={newFormUrl}
                onChange={(e) => setNewFormUrl(e.target.value)}
                placeholder="https://docs.google.com/forms/..."
              />
            </FieldWrapper>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Publish Exam
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(gradingExam)}
        onClose={() => setGradingExam(null)}
        title="Record Examination Score"
        description={gradingExam?.title}
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          <FieldWrapper label="Score Label" htmlFor="ae-score" required>
            <Input
              id="ae-score"
              value={scoreLabel}
              onChange={(e) => setScoreLabel(e.target.value)}
              placeholder="e.g., 18 / 20 or 9 / 10"
            />
          </FieldWrapper>
          <FieldWrapper label="Evaluation Commentary" htmlFor="ae-fb">
            <Textarea
              id="ae-fb"
              rows={3}
              value={teacherFeedback}
              onChange={(e) => setTeacherFeedback(e.target.value)}
            />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setGradingExam(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Result
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
