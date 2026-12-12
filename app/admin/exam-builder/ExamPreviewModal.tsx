'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { AdminExamQuestionWithOptions, ExamPaper } from '@/types/exam';

interface Props {
  open: boolean;
  onClose(): void;
  questions: AdminExamQuestionWithOptions[];
  paper: ExamPaper | null;
}

export function ExamPreviewModal({ open, onClose, questions, paper }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const total = questions.length;
  const question = questions[currentIndex] ?? null;

  const handlePrev = () => setCurrentIndex((i) => Math.max(0, i - 1));
  const handleNext = () => setCurrentIndex((i) => Math.min(total - 1, i + 1));

  React.useEffect(() => {
    if (open) setCurrentIndex(0);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Exam Preview"
      description={paper?.title ?? undefined}
    >
      {total === 0 ? (
        <p className="text-sm text-[#737B75] text-center py-8">No questions to preview.</p>
      ) : (
        <div className="space-y-5">
          <p className="text-xs font-medium text-[#737B75] uppercase tracking-wide">
            Question {currentIndex + 1} of {total}
          </p>

          {question && (
            <div className="space-y-4">
              <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium text-[#202923] leading-relaxed">
                  {question.questionText}
                </p>
                {question.arabicText && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-base text-[#202923] leading-loose"
                  >
                    {question.arabicText}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {question.options.map((opt, idx) => (
                  <label
                    key={opt.id}
                    className="flex items-start gap-3 p-3 rounded-lg border border-[#E7E9E3] bg-[#FFFFFF] opacity-70 cursor-not-allowed"
                  >
                    <input type="radio" disabled className="mt-0.5 shrink-0" />
                    <div>
                      <span className="text-sm text-[#202923]">{opt.optionText}</span>
                      {opt.arabicText && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-sm text-[#525D56] mt-0.5"
                        >
                          {opt.arabicText}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              <p className="text-xs text-[#737B75]">
                Marks: {question.marks}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#E7E9E3]">
            <Button size="sm" variant="outline" onClick={handlePrev} disabled={currentIndex === 0}>
              Previous
            </Button>
            <Button size="sm" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button size="sm" variant="outline" onClick={handleNext} disabled={currentIndex === total - 1}>
              Next
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
