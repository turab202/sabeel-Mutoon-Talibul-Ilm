'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminExamQuestionWithOptions, ExamPaper } from '@/types/exam';
import { apiFetch } from '@/lib/api-client';

async function putQuestion(id: string, body: object) {
  return apiFetch(`/api/admin/exam-questions/${id}`, { method: 'PUT', body });
}

/** Local draft shape — mirrors ExamPaper but all fields optional before first save. */
interface PaperDraft {
  id?: string;
  examinationId?: string | null;
  title: string;
  description: string;
  instructions: string;
  totalMarks: string;
  passingPercentage: number;
  durationMinutes: number;
  allowedAttempts: number;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  showAnswersAfterRelease: boolean;
  status: 'draft' | 'published' | 'archived';
  publishedAt: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function defaultDraft(examinationId: string | null): PaperDraft {
  const now = new Date();
  return {
    examinationId,
    title: '',
    description: '',
    instructions: '',
    totalMarks: '0',
    passingPercentage: 70,
    durationMinutes: 60,
    allowedAttempts: 1,
    randomizeQuestions: false,
    randomizeOptions: false,
    showAnswersAfterRelease: true,
    status: 'draft',
    publishedAt: null,
    createdBy: null,
    createdAt: now,
    updatedAt: now,
  };
}

function toDraft(paper: ExamPaper): PaperDraft {
  return {
    id: paper.id,
    examinationId: paper.examinationId,
    title: paper.title,
    description: paper.description ?? '',
    instructions: paper.instructions ?? '',
    totalMarks: paper.totalMarks,
    passingPercentage: paper.passingPercentage,
    durationMinutes: paper.durationMinutes,
    allowedAttempts: paper.allowedAttempts,
    randomizeQuestions: paper.randomizeQuestions,
    randomizeOptions: paper.randomizeOptions,
    showAnswersAfterRelease: paper.showAnswersAfterRelease,
    status: paper.status,
    publishedAt: paper.publishedAt,
    createdBy: paper.createdBy,
    createdAt: paper.createdAt,
    updatedAt: paper.updatedAt,
  };
}

export function useExamBuilder(urlExamId: string | null) {
  const [selectedExamId, setSelectedExamId] = useState<string | null>(urlExamId);
  const [draft, setDraft] = useState<PaperDraft | null>(null);
  const [questions, setQuestions] = useState<AdminExamQuestionWithOptions[]>([]);
  const [examinations, setExaminations] = useState<any[]>([]);
  const [savedPapers, setSavedPapers] = useState<ExamPaper[]>([]);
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
      setSavedPapers(Array.isArray(paps) ? paps : []);
      setLoading(false);
    }).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to load examinations.');
      setLoading(false);
    });
  }, []);

  // Reset the draft whenever the exam selection or the saved-paper list changes.
  // This uses React's "reset state when a prop changes" pattern (setState during render)
  // instead of a synchronous setState inside an effect, which the lint rules reject.
  const linkageKey = `${selectedExamId ?? 'none'}|${savedPapers.map((p) => p.id).join(',')}`;
  const [prevLinkageKey, setPrevLinkageKey] = useState<string | null>(null);
  if (linkageKey !== prevLinkageKey) {
    setPrevLinkageKey(linkageKey);
    const found = selectedExamId
      ? savedPapers.find((p) => p.examinationId === selectedExamId) ?? null
      : null;
    setDraft(found ? toDraft(found) : selectedExamId ? defaultDraft(selectedExamId) : null);
    setQuestions([]);
  }

  // Load the saved questions for whichever saved paper the draft points at.
  useEffect(() => {
    const paperId = draft?.id ?? null;
    if (!paperId) return;
    let active = true;
    apiFetch<AdminExamQuestionWithOptions[]>(`/api/admin/exam-papers/${paperId}/questions`)
      .then((d) => {
        if (active) setQuestions(Array.isArray(d) ? d : []);
      })
      .catch(() => {
        if (active) setQuestions([]);
      });
    return () => {
      active = false;
    };
  }, [draft?.id]);

  const computedTotalMarks = useMemo(
    () => questions.reduce((s, q) => s + Number(q.marks), 0),
    [questions],
  );

  // paper is the saved ExamPaper (has an id) or null if only a local draft exists
  const paper: ExamPaper | null = draft?.id
    ? (savedPapers.find((p) => p.id === draft.id) ?? null)
    : null;

  const handleChange = (field: string, value: unknown) =>
    setDraft((d) => (d ? { ...d, [field]: value } : d));

  const handleSaveDraft = async () => {
    if (!selectedExamId || !draft) return;
    setSaving(true);
    setError(null);
    try {
      if (!draft.id) {
        // Create new paper
        const created = await apiFetch<ExamPaper>('/api/admin/exam-papers', {
          method: 'POST',
          body: {
            examinationId: selectedExamId,
            title: draft.title.trim() || 'Untitled Paper',
            description: draft.description.trim() || null,
            instructions: draft.instructions.trim() || null,
            totalMarks: computedTotalMarks,
            passingPercentage: draft.passingPercentage,
            durationMinutes: draft.durationMinutes,
            allowedAttempts: draft.allowedAttempts,
            randomizeQuestions: draft.randomizeQuestions,
            randomizeOptions: draft.randomizeOptions,
            showAnswersAfterRelease: draft.showAnswersAfterRelease,
          },
        });
        setSavedPapers((prev) => [...prev, created]);
        setDraft(toDraft(created));
      } else {
        // Update existing paper
        const updated = await apiFetch<ExamPaper>(`/api/admin/exam-papers/${draft.id}`, {
          method: 'PUT',
          body: {
            title: draft.title.trim() || 'Untitled Paper',
            description: draft.description.trim() || null,
            instructions: draft.instructions.trim() || null,
            totalMarks: computedTotalMarks,
            passingPercentage: draft.passingPercentage,
            durationMinutes: draft.durationMinutes,
            allowedAttempts: draft.allowedAttempts,
            randomizeQuestions: draft.randomizeQuestions,
            randomizeOptions: draft.randomizeOptions,
            showAnswersAfterRelease: draft.showAnswersAfterRelease,
          },
        });
        setSavedPapers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setDraft(toDraft(updated));
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save exam paper.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!draft?.id) {
      setError('Save the paper as a draft first before publishing.');
      return false;
    }
    if (questions.length === 0) {
      setError('Add at least one question before publishing.');
      return false;
    }
    setSaving(true);
    setError(null);
    try {
      const published = await apiFetch<ExamPaper>(`/api/admin/exam-papers/${draft.id}/publish`, {
        method: 'POST',
      });
      setSavedPapers((prev) => prev.map((p) => (p.id === published.id ? published : p)));
      setDraft(toDraft(published));
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to publish exam paper.');
      return false;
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
    // Expose draft as the paper-like object for the UI (has all editable fields)
    paper: draft as ExamPaper | null,
    // savedPaper has the DB id — used to gate "Add Question" and "Publish"
    savedPaperId: draft?.id ?? null,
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
