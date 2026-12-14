'use client';

import React, { use, useEffect, useState } from 'react';
import { ExamQuestionWithOptions } from '@/types/exam';
import { apiFetch } from '@/lib/api-client';
import InstructionsScreen from './InstructionsScreen';
import ActiveExamScreen from './ActiveExamScreen';
import ResultsScreen from './ResultsScreen';

type Screen = 'loading' | 'instructions' | 'active' | 'results';

interface ExamMeta {
  examTitle: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  totalMarks: string;
  passingPercentage: number;
}

interface ResultData {
  score: number;
  percentage: number;
  passed: boolean;
  totalMarks: string;
}

export default function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: examId } = use(params);

  const [screen, setScreen] = useState<Screen>('loading');
  const [meta, setMeta] = useState<ExamMeta | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [questions, setQuestions] = useState<ExamQuestionWithOptions[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState<ResultData | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        // Try to fetch exam metadata from list endpoint (raw payload — an array)
        const list = await apiFetch<Array<{ id: string; title?: string; description?: string | null; instructions?: string | null; paper?: { durationMinutes?: number; totalMarks?: string } | null } | null>>('/api/student/examinations').catch(() => null);
        if (!cancelled && Array.isArray(list)) {
          const examEntry = list.find((e) => e?.id === examId) ?? null;
          if (examEntry?.paper) {
            setMeta({
              examTitle: examEntry.title ?? 'Examination',
              description: examEntry.description ?? null,
              instructions: examEntry.instructions ?? null,
              durationMinutes: examEntry.paper.durationMinutes ?? 60,
              totalMarks: examEntry.paper.totalMarks ?? '0',
              passingPercentage: 50,
            });
          } else if (examEntry) {
            setMeta({
              examTitle: examEntry.title ?? 'Examination',
              description: examEntry.description ?? null,
              instructions: null,
              durationMinutes: 60,
              totalMarks: '0',
              passingPercentage: 50,
            });
          }
        }

        // Check for existing session (404 simply means none is active yet)
        const sessionData = await apiFetch<{
          session: { id: string; expiresAt: unknown };
          questions: ExamQuestionWithOptions[];
          answers: Array<{ questionId: string; selectedOptionId: string | null }>;
        }>(`/api/student/examinations/${examId}/session`);
        if (cancelled) return;

        const answersMap: Record<string, string> = {};
        for (const a of sessionData.answers ?? []) {
          if (a.selectedOptionId) answersMap[a.questionId] = a.selectedOptionId;
        }
        // Restore from localStorage if available
        try {
          const saved = localStorage.getItem(`exam_session_${examId}`);
          if (saved) {
            const local = JSON.parse(saved) as Record<string, string>;
            Object.assign(answersMap, local);
          }
        } catch { /* ignore */ }
        setSessionId(sessionData.session.id);
        setExpiresAt(String(sessionData.session.expiresAt));
        setQuestions(sessionData.questions);
        setAnswers(answersMap);
        setScreen('active');
      } catch {
        setScreen('instructions');
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [examId]);

  const handleStarted = (
    sid: string,
    exp: string,
    qs: ExamQuestionWithOptions[],
    ans: Record<string, string>
  ) => {
    setSessionId(sid);
    setExpiresAt(exp);
    setQuestions(qs);
    setAnswers(ans);
    setCurrentIndex(0);
    setScreen('active');
  };

  const handleAnswerChange = (questionId: string, optionId: string) => {
    setAnswers((prev) => {
      const updated = { ...prev, [questionId]: optionId };
      try {
        localStorage.setItem(`exam_session_${examId}`, JSON.stringify(updated));
      } catch { /* ignore */ }
      return updated;
    });
    // Fire-and-forget save
    void apiFetch(`/api/student/examinations/${examId}/answer`, {
      method: 'POST',
      body: { questionId, selectedOptionId: optionId },
    }).catch(() => undefined);
  };

  const handleSubmit = async () => {
    try {
      const data = await apiFetch<{
        score: number | string;
        percentage: number | string;
        passed: boolean;
      }>(`/api/student/examinations/${examId}/submit`, {
        method: 'POST',
        body: { confirm: true },
      });
      try { localStorage.removeItem(`exam_session_${examId}`); } catch { /* ignore */ }
      setResult({
        score: Number(data?.score ?? 0),
        percentage: Number(data?.percentage ?? 0),
        passed: Boolean(data?.passed),
        totalMarks: meta?.totalMarks ?? '0',
      });
      setScreen('results');
    } catch {
      // If network error, still try to clear local
      try { localStorage.removeItem(`exam_session_${examId}`); } catch { /* ignore */ }
    }
  };

  if (screen === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-sm text-[#737B75]">Loading examination…</p>
      </div>
    );
  }

  if (screen === 'instructions') {
    return (
      <InstructionsScreen
        examId={examId}
        examTitle={meta?.examTitle ?? 'Examination'}
        description={meta?.description ?? null}
        instructions={meta?.instructions ?? null}
        durationMinutes={meta?.durationMinutes ?? 60}
        totalMarks={meta?.totalMarks ?? '0'}
        passingPercentage={meta?.passingPercentage ?? 50}
        onStarted={handleStarted}
      />
    );
  }

  if (screen === 'active') {
    return (
      <ActiveExamScreen
        examId={examId}
        examTitle={meta?.examTitle ?? 'Examination'}
        sessionId={sessionId}
        questions={questions}
        answers={answers}
        currentIndex={currentIndex}
        expiresAt={expiresAt}
        onAnswerChange={handleAnswerChange}
        onIndexChange={setCurrentIndex}
        onSubmitRequest={handleSubmit}
      />
    );
  }

  if (screen === 'results' && result) {
    return (
      <ResultsScreen
        score={result.score}
        percentage={result.percentage}
        passed={result.passed}
        totalMarks={result.totalMarks}
        onBack={() => setScreen('instructions')}
      />
    );
  }

  return null;
}
