'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Textarea } from '@/components/ui/Input';
import { AdminExamQuestionWithOptions } from '@/types/exam';
import { apiFetch } from '@/lib/api-client';

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

interface OptionDraft {
  optionText: string;
  arabicText: string;
  isCorrect: boolean;
}

function makeDefaultOptions(): OptionDraft[] {
  return OPTION_LABELS.map(() => ({ optionText: '', arabicText: '', isCorrect: false }));
}

interface Props {
  open: boolean;
  onClose(): void;
  paperId: string;
  question: AdminExamQuestionWithOptions | null;
  onSaved(q: AdminExamQuestionWithOptions): void;
}

export function QuestionModal({ open, onClose, paperId, question, onSaved }: Props) {
  const [questionText, setQuestionText] = useState('');
  const [arabicText, setArabicText] = useState('');
  const [marks, setMarks] = useState('1');
  const [explanation, setExplanation] = useState('');
  const [options, setOptions] = useState<OptionDraft[]>(makeDefaultOptions());
  const [correctIndex, setCorrectIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Populate/reset form when modal opens — deferred to avoid synchronous setState in effect
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (!open) { prevOpenRef.current = false; return; }
    if (prevOpenRef.current) return;
    prevOpenRef.current = true;

    // Defer to avoid calling setState synchronously in effect body
    Promise.resolve().then(() => {
      if (question) {
        setQuestionText(question.questionText);
        setArabicText(question.arabicText ?? '');
        setMarks(String(question.marks));
        setExplanation(question.explanation ?? '');
        const opts = question.options.slice(0, 4);
        setOptions(opts.map((o) => ({ optionText: o.optionText, arabicText: o.arabicText ?? '', isCorrect: o.isCorrect })));
        const ci = opts.findIndex((o) => o.isCorrect);
        setCorrectIndex(ci >= 0 ? ci : 0);
      } else {
        setQuestionText('');
        setArabicText('');
        setMarks('1');
        setExplanation('');
        setOptions(makeDefaultOptions());
        setCorrectIndex(0);
      }
      setError(null);
    });
  }, [open, question]);

  const updateOption = (idx: number, field: keyof OptionDraft, value: string | boolean) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? { ...o, [field]: value } : o)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) { setError('Question text is required.'); return; }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        questionText: questionText.trim(),
        arabicText: arabicText.trim() || null,
        marks: Number(marks),
        explanation: explanation.trim() || null,
        options: options.map((o, i) => ({
          optionText: o.optionText,
          arabicText: o.arabicText || null,
          isCorrect: i === correctIndex,
        })),
      };
      const url = question
        ? `/api/admin/exam-questions/${question.id}`
        : `/api/admin/exam-papers/${paperId}/questions`;
      const method = question ? 'PUT' : 'POST';
      const data = await apiFetch<AdminExamQuestionWithOptions>(url, { method, body: payload });
      onSaved(data);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={question ? 'Edit Question' : 'Add Question'} description="Use one clear question and select one correct answer." size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <FieldWrapper label="Question Text (English)" htmlFor="qm-text" required>
          <Textarea id="qm-text" rows={3} value={questionText} onChange={(e) => setQuestionText(e.target.value)} />
        </FieldWrapper>

        <FieldWrapper label="Arabic Text" htmlFor="qm-arabic">
          <Textarea id="qm-arabic" rows={2} dir="rtl" lang="ar" className="font-arabic" value={arabicText} onChange={(e) => setArabicText(e.target.value)} />
        </FieldWrapper>

        <fieldset className="space-y-3">
          <legend className="mb-1 text-[13px] font-semibold text-[#202923]">Answer Options</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {OPTION_LABELS.map((label, idx) => (
            <div key={idx} className={`space-y-2 rounded-lg border p-3 ${correctIndex === idx ? 'border-[#173D35] bg-[#EFF7F3]' : 'border-[#E7E9E3] bg-[#FAF8F2]'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#173D35] w-16 shrink-0">Option {label}</span>
                <Input value={options[idx]?.optionText ?? ''} onChange={(e) => updateOption(idx, 'optionText', e.target.value)} placeholder={`Answer ${label}`} required />
              </div>
              <Input value={options[idx]?.arabicText ?? ''} onChange={(e) => updateOption(idx, 'arabicText', e.target.value)} dir="rtl" lang="ar" className="font-arabic" placeholder="Arabic text (optional)" />
              <label className="flex min-h-8 items-center gap-2 text-xs font-medium text-[#525D56] cursor-pointer">
                <input type="radio" name="correct-option" checked={correctIndex === idx} onChange={() => setCorrectIndex(idx)} />
                Correct answer
              </label>
            </div>
          ))}
          </div>
        </fieldset>

        <FieldWrapper label="Marks" htmlFor="qm-marks">
          <Input id="qm-marks" type="number" min={1} value={marks} onChange={(e) => setMarks(e.target.value)} />
        </FieldWrapper>

        <FieldWrapper label="Explanation" htmlFor="qm-explanation">
          <Textarea id="qm-explanation" rows={2} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </FieldWrapper>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={saving} disabled={saving}>{saving ? 'Saving…' : question ? 'Update' : 'Add Question'}</Button>
        </div>
      </form>
    </Modal>
  );
}
