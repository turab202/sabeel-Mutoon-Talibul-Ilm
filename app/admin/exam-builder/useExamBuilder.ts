'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { AdminExamQuestionWithOptions, ExamPaper } from '@/types/exam';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

async function putQuestion(id: string, body: object) {
  return fetch(`/api/admin/exam-questions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function useExamBuilder(urlExamId: string | null) {
  const { examinations: mockExams } = useSabeel();
  const [selectedExamId, setSelectedExamId] = useState<string | null>(urlExamId);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [questions, setQuestions] = useState<AdminExamQuestionWithOptions[]>([]);
  const [realExaminations, setRealExaminations] = useState<any[]>([]);
  const [papers, setPapers] = useState<ExamPaper[]>([]);
  const [loading, setLoading] = useState(!isMock);
  const [saving, setSaving] = useState(false);

  const examinations = isMock ? mockExams : realExaminations;

  useEffect(() => {
    if (isMock) return;
    Promise.all([
      fetch('/api/admin/examinations').then((r) => r.json()),
      fetch('/api/admin/exam-papers').then((r) => r.json()),
    ]).then(([exams, paps]) => {
      setRealExaminations(Array.isArray(exams) ? exams : exams.examinations ?? []);
      setPapers(Array.isArray(paps) ? paps : paps.papers ?? []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (isMock || !selectedExamId) return;
    const found = papers.find((p) => p.examinationId === selectedExamId) ?? null;
    Promise.resolve().then(() => {
      setPaper(found);
      if (found) {
        fetch(`/api/admin/exam-papers/${found.id}/questions`).then((r) => r.json())
          .then((d) => setQuestions(Array.isArray(d) ? d : d.questions ?? []));
      } else { setQuestions([]); }
    });
  }, [selectedExamId, papers]);

  const computedTotalMarks = useMemo(() => questions.reduce((s, q) => s + Number(q.marks), 0), [questions]);

  const handleChange = (field: string, value: unknown) => setPaper((p) => (p ? { ...p, [field]: value } : null));

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      if (!paper && !selectedExamId) return;
      if (!paper) {
        const res = await fetch('/api/admin/exam-papers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ examinationId: selectedExamId, title: 'Untitled Paper', passingPercentage: 60, durationMinutes: 60, allowedAttempts: 1 }) });
        const d = await res.json(); setPaper(d); setPapers((prev) => [...prev, d]);
      } else {
        const res = await fetch(`/api/admin/exam-papers/${paper.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(paper) });
        setPaper(await res.json());
      }
    } finally { setSaving(false); }
  };

  const handlePublish = async () => {
    if (!paper) return;
    setSaving(true);
    try { const res = await fetch(`/api/admin/exam-papers/${paper.id}/publish`, { method: 'POST' }); setPaper(await res.json()); }
    finally { setSaving(false); }
  };

  const handleSaveQuestion = useCallback((saved: AdminExamQuestionWithOptions) => {
    setQuestions((prev) => { const i = prev.findIndex((q) => q.id === saved.id); return i >= 0 ? prev.map((q) => (q.id === saved.id ? saved : q)) : [...prev, saved]; });
  }, []);

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/exam-questions/${id}`, { method: 'DELETE' });
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const swapQuestions = async (idxA: number, idxB: number) => {
    const a = questions[idxA]; const b = questions[idxB];
    await Promise.all([putQuestion(a.id, { orderIndex: b.orderIndex }), putQuestion(b.id, { orderIndex: a.orderIndex })]);
    setQuestions((prev) => { const arr = [...prev]; [arr[idxA], arr[idxB]] = [{ ...arr[idxA], orderIndex: arr[idxB].orderIndex }, { ...arr[idxB], orderIndex: arr[idxA].orderIndex }]; return arr; });
  };

  const handleMoveUp = (id: string) => { const i = questions.findIndex((q) => q.id === id); if (i > 0) swapQuestions(i, i - 1); };
  const handleMoveDown = (id: string) => { const i = questions.findIndex((q) => q.id === id); if (i >= 0 && i < questions.length - 1) swapQuestions(i, i + 1); };

  return { examinations, selectedExamId, setSelectedExamId, paper, questions, computedTotalMarks, loading, saving, handleChange, handleSaveDraft, handlePublish, handleSaveQuestion, handleDelete, handleMoveUp, handleMoveDown };
}
