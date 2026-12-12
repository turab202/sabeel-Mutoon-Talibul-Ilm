'use client';

import React, { useState } from 'react';
import { Clock, FileText } from 'lucide-react';
import { ExamQuestionWithOptions } from '@/types/exam';
import { Button } from '@/components/ui/Button';

export default function InstructionsScreen({
  examId,
  examTitle,
  description,
  instructions,
  durationMinutes,
  totalMarks,
  passingPercentage,
  onStarted,
}: {
  examId: string;
  examTitle: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  totalMarks: string;
  passingPercentage: number;
  onStarted: (
    sessionId: string,
    expiresAt: string,
    questions: ExamQuestionWithOptions[],
    answers: Record<string, string>
  ) => void;
}) {
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStart = async () => {
    setStarting(true);
    setError(null);
    try {
      const startRes = await fetch(`/api/student/examinations/${examId}/start`, {
        method: 'POST',
      });
      if (!startRes.ok) {
        const data = await startRes.json().catch(() => ({}));
        setError(data?.error ?? `Failed to start exam (${startRes.status})`);
        return;
      }
      const { data: startData } = await startRes.json();
      const sessionRes = await fetch(`/api/student/examinations/${examId}/session`);
      if (!sessionRes.ok) {
        setError('Could not load exam questions. Please refresh.');
        return;
      }
      const { data: sessionData } = await sessionRes.json();
      const answersMap: Record<string, string> = {};
      for (const a of sessionData.answers ?? []) {
        if (a.selectedOptionId) answersMap[a.questionId] = a.selectedOptionId;
      }
      onStarted(startData.sessionId, String(startData.expiresAt), sessionData.questions, answersMap);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-8 px-4">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">{examTitle}</h1>
        {description && (
          <p className="text-sm text-[#525D56] leading-relaxed">{description}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="inline-flex items-center gap-2 bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3 py-2 text-sm text-[#1E6B4B]">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{durationMinutes} minutes</span>
        </div>
        <div className="inline-flex items-center gap-2 bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3 py-2 text-sm text-[#1E6B4B]">
          <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{totalMarks} marks</span>
        </div>
        <div className="inline-flex items-center gap-2 bg-[#F2F6F8] border border-[#CBD8DF] rounded-lg px-3 py-2 text-sm text-[#3B5B6D]">
          <span>Passing: {passingPercentage}%</span>
        </div>
      </div>

      {instructions && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#202923] mb-2">Instructions</h2>
          <p className="text-sm text-[#525D56] leading-relaxed whitespace-pre-line">{instructions}</p>
        </div>
      )}

      {error && (
        <div className="bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg px-4 py-3 text-sm text-[#B42318]">
          {error}
        </div>
      )}

      <Button size="lg" onClick={handleStart} disabled={starting}>
        {starting ? 'Starting…' : 'Start Examination'}
      </Button>
    </div>
  );
}
