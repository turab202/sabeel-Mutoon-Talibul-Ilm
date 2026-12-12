'use client';

import React from 'react';
import { ExamQuestionWithOptions } from '@/types/exam';

const LABELS = ['A', 'B', 'C', 'D'];

export default function QuestionView({
  question,
  selectedOptionId,
  onSelect,
}: {
  question: ExamQuestionWithOptions;
  selectedOptionId: string | null;
  onSelect: (optionId: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
        <p className="text-base font-medium text-[#202923] leading-relaxed">
          {question.questionText}
        </p>
        {question.arabicText && (
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-lg leading-loose text-[#202923]"
          >
            {question.arabicText}
          </p>
        )}
      </div>

      <div className="space-y-2.5">
        {question.options.map((option, idx) => {
          const isSelected = option.id === selectedOptionId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option.id)}
              className={[
                'w-full text-left rounded-xl border p-4 transition-colors cursor-pointer',
                isSelected
                  ? 'ring-2 ring-[#173D35] border-[#173D35] bg-[#EFF7F3]'
                  : 'border-[#E7E9E3] bg-[#FFFFFF] hover:bg-[#FAF8F2]',
              ].join(' ')}
            >
              <div className="flex items-start gap-3">
                <span
                  className={[
                    'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 mt-0.5',
                    isSelected
                      ? 'bg-[#173D35] text-[#FFFFFF]'
                      : 'bg-[#EFECE0] text-[#525D56]',
                  ].join(' ')}
                >
                  {LABELS[idx] ?? idx + 1}
                </span>
                <div className="space-y-1 flex-1">
                  <span className="text-sm text-[#202923]">{option.optionText}</span>
                  {option.arabicText && (
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-sm leading-loose text-[#525D56]"
                    >
                      {option.arabicText}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
