'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { ExamPaper } from '@/types/exam';

interface Props {
  paper: ExamPaper | null;
  savedPaperId: string | null;
  examinations: any[];
  selectedExamId: string | null;
  computedTotalMarks: number;
  saving: boolean;
  onExamSelect(id: string): void;
  onChange(field: string, value: unknown): void;
  onSaveDraft(): void;
  onPublish(): void;
}

export function PaperSettingsPanel({
  paper,
  savedPaperId,
  examinations,
  selectedExamId,
  computedTotalMarks,
  saving,
  onExamSelect,
  onChange,
  onSaveDraft,
  onPublish,
}: Props) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const writtenExams = examinations.filter((e: any) => e.type === 'written');

  return (
    <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-4 sm:p-6 space-y-5">
      <div className="border-b border-[#E7E9E3] pb-4">
        <h2 className="text-base font-semibold text-[#202923]">Paper Settings</h2>
        <p className="mt-1 text-xs text-[#737B75]">Choose the examination and set its basic rules.</p>
      </div>

      <FieldWrapper label="Examination" htmlFor="ps-exam" required>
        <Select
          id="ps-exam"
          value={selectedExamId ?? ''}
          onChange={(e) => onExamSelect(e.target.value)}
        >
          <option value="">— Select an examination —</option>
          {writtenExams.map((ex: any) => (
            <option key={ex.id} value={ex.id}>
              {ex.title}
            </option>
          ))}
        </Select>
      </FieldWrapper>

      <FieldWrapper label="Paper Title" htmlFor="ps-title" required>
        <Input
          id="ps-title"
          value={paper?.title ?? ''}
          onChange={(e) => onChange('title', e.target.value)}
          placeholder="e.g., Final Written Examination"
        />
      </FieldWrapper>

      <FieldWrapper label="Description" htmlFor="ps-desc">
        <Textarea
          id="ps-desc"
          rows={2}
          value={paper?.description ?? ''}
          onChange={(e) => onChange('description', e.target.value)}
        />
      </FieldWrapper>

      <FieldWrapper label="Instructions" htmlFor="ps-instr">
        <Textarea
          id="ps-instr"
          rows={3}
          value={paper?.instructions ?? ''}
          onChange={(e) => onChange('instructions', e.target.value)}
        />
      </FieldWrapper>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FieldWrapper label="Duration (min)" htmlFor="ps-duration">
          <Input
            id="ps-duration"
            type="number"
            min={1}
            value={paper?.durationMinutes ?? ''}
            onChange={(e) => onChange('durationMinutes', Number(e.target.value))}
          />
        </FieldWrapper>
        <FieldWrapper label="Total Marks" htmlFor="ps-total">
          <Input
            id="ps-total"
            value={computedTotalMarks}
            readOnly
            className="bg-[#EFECE0]/50"
          />
        </FieldWrapper>
        <FieldWrapper label="Passing %" htmlFor="ps-pass">
          <Input
            id="ps-pass"
            type="number"
            min={0}
            max={100}
            value={paper?.passingPercentage ?? ''}
            onChange={(e) => onChange('passingPercentage', Number(e.target.value))}
          />
        </FieldWrapper>
      </div>

      <FieldWrapper label="Allowed Attempts" htmlFor="ps-attempts">
        <Input
          id="ps-attempts"
          type="number"
          min={1}
          value={paper?.allowedAttempts ?? ''}
          onChange={(e) => onChange('allowedAttempts', Number(e.target.value))}
        />
      </FieldWrapper>

      <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <legend className="sr-only">Paper options</legend>
        {(
          [
            { key: 'randomizeQuestions', label: 'Randomize Questions' },
            { key: 'randomizeOptions', label: 'Randomize Options' },
            { key: 'showAnswersAfterRelease', label: 'Show Answers After Release' },
          ] as const
        ).map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-sm text-[#202923] cursor-pointer">
            <input
              type="checkbox"
              checked={paper ? Boolean(paper[key]) : false}
              onChange={(e) => onChange(key, e.target.checked)}
              className="rounded border-[#D4D8CE]"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="flex items-center gap-3 pt-2 border-t border-[#E7E9E3]">
        <Button variant="outline" onClick={onSaveDraft} loading={saving} disabled={saving}>
          {saving ? 'Saving…' : 'Save Draft'}
        </Button>
        <Button
          onClick={() => setConfirmOpen(true)}
          disabled={!savedPaperId || paper?.status !== 'draft'}
        >
          Publish
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={onPublish}
        title="Publish Exam Paper"
        message="Once published, this paper will be visible to eligible students. Continue?"
        confirmLabel="Publish"
      />
    </div>
  );
}
