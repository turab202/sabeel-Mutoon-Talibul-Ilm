'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminExamQuestionWithOptions, ExamPaper } from '@/types/exam';
import { apiFetch } from '@/lib/api-client';

async function putQuestion(id: string, body: object) {
  return apiFetch(`/api/admin/exam-questions/${id}`, { method: 'PUT', body });
}

export function useExamBuilder(urlExamId: string | null) {
  const [selectedExamId, setSelectedExamId] = useState<string | null>(urlExamId);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [questions, setQuestions] = useState<AdminExamQuestionWithOptions[]>([]);
  const [examinations, setExaminations] = useState<any[]>([]);
  const [papers, setPapers] = useState<ExamPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load examinations and papers on mount
  useEffect(() => {
    Promise.all([
      apiFetch<any[]>('/api/admin/examinations'),
      apiFetch<ExamPaper[]>('/api/admin/exam-papers'),
    ]).then(([exams, paps]) => {
      setExaminations(Array.isArray(exams) ? exams : []);
      setPapers(Array.isArray(paps) ? paps : []);
      setLoading(false);
    }).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to load examinations.');
      setLoading(false);
    });
  }, []);

  // When selectedExamId changes, find the linked paper and load its questions
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!selectedExamId) { setPaper(null); setQuestions([]); return; }
    const found = papers.find((p) => p.examinationId === selectedExamId) ?? null;
    setPaper(found);
    if (found) {
      apiFetch<AdminExamQuestionWithOptions[]>(`/api/admin/exam-papers/${found.id}/questions`)
        .then((d) => setQuestions(Array.isArray(d) ? d : []))
        .catch(() => setQuestions([]));
    } else {
      setQuestions([]);
    }
  }, [selectedExamId, papers]);

  const computedTotalMarks = useMemo(
    () => questions.reduce((s, q) => s + Number(q.marks), 0),
    [questions],
  );

  const handleChange = (field: string, value: unknown) =>
    setPaper((p) => (p ? { ...p, [field]: value } : null));

  const handleSaveDraft = async () => {
    setSaving(true);
    setError(null);
    try {
      if (!paper && !selectedExamId) return;
      if (!paper) {
        const d = await apiFetch<ExamPaper>('/api/admin/exam-papers', {
          method: 'POST',
          body: {
            examinationId: selectedExamId,
            title: 'Untitled Paper',
            description: null,
            instructions: null,
            totalMarks: computedTotalMarks,
            passingPercentage: 70,
            durationMinutes: 60,
            allowedAttempts: 1,
            randomizeQuestions: false,
            randomizeOptions: false,
            showAnswersAfterRelease: true,
          },
        });
        setPaper(d);
        setPapers((prev) => [...prev, d]);
      } else {
        const d = await apiFetch<ExamPaper>(`/api/admin/exam-papers/${paper.id}`, {
          method: 'PUT',
          body: { ...paper, totalMarks: computedTotalMarks },
        });
        setPaper(d);
        setPapers((prev) => prev.map((p) => (p.id === d.id ? d : p)));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save exam paper.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!paper) return;
    if (questions.length === 0) {
      setError('Add at least one question before publishing.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const d = await apiFetch<ExamPaper>(`/api/admin/exam-papers/${paper.id}/publish`, {
        method: 'POST',
      });
      setPaper(d);
      setPapers((prev) => prev.map((p) => (p.id === d.id ? d : p)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to publish exam paper.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuestion = useCallback((saved: AdminExamQuestionWithOptions) => {
    setQuestions((prev) => {
      const i = prev.findIndex((q) => q.id === saved.id);
      return i >= 0 ? prev.map((q) => (q.id === saved.id ? saved : q)) : [...prev, saved];
    });
  }, []);

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/admin/exam-questions/${id}`, { method: 'DELETE' }).catch(() => undefined);
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const swapQuestions = async (idxA: number, idxB: number) => {
    const a = questions[idxA];
    const b = questions[idxB];
    await Promise.all([
      putQuestion(a.id, { orderIndex: b.orderIndex }),
      putQuestion(b.id, { orderIndex: a.orderIndex }),
    ]);
    setQuestions((prev) => {
      const arr = [...prev];
      [arr[idxA], arr[idxB]] = [
        { ...arr[idxA], orderIndex: arr[idxB].orderIndex },
        { ...arr[idxB], orderIndex: arr[idxA].orderIndex },
      ];
      return arr;
    });
  };

  const handleMoveUp = (id: string) => {
    const i = questions.findIndex((q) => q.id === id);
    if (i > 0) void swapQuestions(i, i - 1);
  };
  const handleMoveDown = (id: string) => {
    const i = questions.findIndex((q) => q.id === id);
    if (i >= 0 && i < questions.length - 1) void swapQuestions(i, i + 1);
  };

  return {
    examinations,
    selectedExamId,
    setSelectedExamId,
    paper,
    questions,
    computedTotalMarks,
    loading,
    saving,
    error,
    handleChange,
    handleSaveDraft,
    handlePublish,
    handleSaveQuestion,
    handleDelete,
    handleMoveUp,
    handleMoveDown,
  };
}
