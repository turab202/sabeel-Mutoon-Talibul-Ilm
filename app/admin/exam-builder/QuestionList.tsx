'use client';

import React from 'react';
import { ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { AdminExamQuestionWithOptions } from '@/types/exam';

interface Props {
  questions: AdminExamQuestionWithOptions[];
  addDisabled?: boolean;
  onAdd(): void;
  onEdit(q: AdminExamQuestionWithOptions): void;
  onDelete(id: string): void;
  onMoveUp(id: string): void;
  onMoveDown(id: string): void;
}

export function QuestionList({
  questions,
  addDisabled = false,
  onAdd,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Props) {
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  return (
    <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#202923]">
          Questions ({questions.length})
        </h2>
        <Button size="sm" onClick={onAdd} disabled={addDisabled}>
          Add Question
        </Button>
      </div>

      {questions.length === 0 ? (
        <p className="text-sm text-[#737B75] text-center py-8">
          No questions yet. Add your first question above.
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div
              key={q.id}
              className="flex items-start gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4"
            >
              <span className="shrink-0 w-7 h-7 rounded-full bg-[#173D35] text-[#FFFFFF] text-xs font-medium flex items-center justify-center">
                {q.orderIndex}
              </span>

              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#202923] leading-snug">
                  {q.questionText.length > 80
                    ? q.questionText.slice(0, 80) + '…'
                    : q.questionText}
                </p>
                <span className="inline-block mt-1.5 text-xs font-medium text-[#173D35] bg-[#EFF7F3] border border-[#C2DFD2] rounded px-2 py-0.5">
                  {q.marks} mark{Number(q.marks) !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onMoveUp(q.id)}
                  disabled={idx === 0}
                  aria-label="Move question up"
                  className="p-1.5 rounded text-[#525D56] hover:text-[#202923] hover:bg-[#EFECE0] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onMoveDown(q.id)}
                  disabled={idx === questions.length - 1}
                  aria-label="Move question down"
                  className="p-1.5 rounded text-[#525D56] hover:text-[#202923] hover:bg-[#EFECE0] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(q)}
                  aria-label="Edit question"
                  className="p-1.5 rounded text-[#525D56] hover:text-[#202923] hover:bg-[#EFECE0] transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(q.id)}
                  aria-label="Delete question"
                  className="p-1.5 rounded text-[#B42318] hover:bg-[#FDF3F2] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-[#E7E9E3]">
        <Button size="sm" variant="outline" onClick={onAdd} disabled={addDisabled}>
          Add Question
        </Button>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={() => { if (deleteId) { onDelete(deleteId); setDeleteId(null); } }}
        title="Delete Question"
        message="Are you sure you want to delete this question? This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
      />
    </div>
  );
}
