'use client';

import React from 'react';

type QuestionItem = { id: string };

export default function QuestionNavigator({
  questions,
  answers,
  currentIndex,
  onSelect,
}: {
  questions: QuestionItem[];
  answers: Record<string, string>;
  currentIndex: number;
  onSelect: (index: number) => void;
}) {
  return (
    <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4">
      <p className="text-xs font-semibold text-[#173D35] mb-3">Questions</p>
      <div className="grid grid-cols-5 gap-1.5">
        {questions.map((q, idx) => {
          const answered = Boolean(answers[q.id]);
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Question ${idx + 1}${answered ? ', answered' : ''}`}
              className={[
                'h-9 w-full rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                isCurrent
                  ? 'ring-2 ring-[#173D35] bg-[#EFF7F3] text-[#1E6B4B]'
                  : answered
                  ? 'bg-[#EFF7F3] text-[#1E6B4B]'
                  : 'bg-[#EFECE0] text-[#525D56]',
              ].join(' ')}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#737B75] mt-3">
        {Object.keys(answers).length} of {questions.length} answered
      </p>
    </div>
  );
}
