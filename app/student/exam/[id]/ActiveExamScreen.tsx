'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ExamQuestionWithOptions } from '@/types/exam';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import ExamTimer from './ExamTimer';
import QuestionNavigator from './QuestionNavigator';
import QuestionView from './QuestionView';

export default function ActiveExamScreen({
  examId,
  examTitle,
  sessionId,
  questions,
  answers,
  currentIndex,
  expiresAt,
  onAnswerChange,
  onIndexChange,
  onSubmitRequest,
}: {
  examId: string;
  examTitle: string;
  sessionId: string;
  questions: ExamQuestionWithOptions[];
  answers: Record<string, string>;
  currentIndex: number;
  expiresAt: string;
  onAnswerChange: (questionId: string, optionId: string) => void;
  onIndexChange: (index: number) => void;
  onSubmitRequest: () => void;
}) {
  const [lowTime, setLowTime] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [autoSubmitting, setAutoSubmitting] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;
  const allAnswered = answeredCount === questions.length;

  const handleExpire = () => {
    setAutoSubmitting(true);
    onSubmitRequest();
  };

  if (!currentQuestion) return null;

  return (
    <div className="min-h-screen bg-[#FAF8F2] flex flex-col">
      {/* Top bar */}
      <div className="sticky top-0 z-10 bg-[#FFFFFF] border-b border-[#E7E9E3] px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-sm font-semibold text-[#173D35] truncate">{examTitle}</h1>
          <span className="text-xs text-[#737B75] shrink-0">
            {answeredCount} of {questions.length} answered
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#737B75]">Time:</span>
          <ExamTimer
            expiresAt={expiresAt}
            onExpire={handleExpire}
            onLowTime={() => setLowTime(true)}
          />
        </div>
      </div>

      {lowTime && !autoSubmitting && (
        <div className="bg-[#B42318] text-[#FFFFFF] px-4 py-2 text-sm font-medium text-center">
          <AlertTriangle className="w-4 h-4 inline mr-1.5" aria-hidden="true" />
          Less than 5 minutes remaining. Submit when you are ready.
        </div>
      )}

      {autoSubmitting && (
        <div className="fixed inset-0 z-50 bg-[#202923]/70 flex items-center justify-center">
          <div className="bg-[#FFFFFF] rounded-xl p-8 text-center space-y-3 max-w-sm mx-4">
            <p className="text-lg font-semibold text-[#202923]">Time expired</p>
            <p className="text-sm text-[#525D56]">Submitting your examination…</p>
          </div>
        </div>
      )}

      <div className="flex flex-1 gap-0 lg:gap-6 p-4 max-w-6xl mx-auto w-full">
        {/* Sidebar navigator (hidden on mobile) */}
        <aside className="hidden lg:block w-52 shrink-0">
          <div className="sticky top-20">
            <QuestionNavigator
              questions={questions}
              answers={answers}
              currentIndex={currentIndex}
              onSelect={onIndexChange}
            />
          </div>
        </aside>

        {/* Main question area */}
        <main className="flex-1 space-y-5 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#173D35]">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <span className="text-xs text-[#737B75]">
              {currentQuestion.marks} mark{Number(currentQuestion.marks) !== 1 ? 's' : ''}
            </span>
          </div>

          <QuestionView
            question={currentQuestion}
            selectedOptionId={answers[currentQuestion.id] ?? null}
            onSelect={(optionId) => onAnswerChange(currentQuestion.id, optionId)}
          />

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex === 0}
              onClick={() => onIndexChange(currentIndex - 1)}
            >
              Previous
            </Button>
            <div className="flex gap-2">
              {(allAnswered || isLast) && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setSubmitConfirmOpen(true)}
                >
                  Submit Exam
                </Button>
              )}
              {!isLast && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onIndexChange(currentIndex + 1)}
                >
                  Next
                </Button>
              )}
            </div>
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={submitConfirmOpen}
        onClose={() => setSubmitConfirmOpen(false)}
        onConfirm={() => {
          setSubmitConfirmOpen(false);
          onSubmitRequest();
        }}
        title="Submit Examination"
        message={`You have answered ${answeredCount} of ${questions.length} questions. Submit your answers? This cannot be undone.`}
        confirmLabel="Submit"
      />
    </div>
  );
}
