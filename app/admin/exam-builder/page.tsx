'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Eye } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Button } from '@/components/ui/Button';
import { AdminExamQuestionWithOptions, ExamPaper } from '@/types/exam';
import { PaperSettingsPanel } from './PaperSettingsPanel';
import { QuestionList } from './QuestionList';
import { QuestionModal } from './QuestionModal';
import { ExamPreviewModal } from './ExamPreviewModal';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function ExamBuilderInner() {
  const { examinations: mockExams } = useSabeel();
  const searchParams = useSearchParams();
  const urlExamId = searchParams.get('examId');

  const [selectedExamId, setSelectedExamId] = useState<string | null>(urlExamId);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [questions, setQuestions] = useState<AdminExamQuestionWithOptions[]>([]);
  const [realExaminations, setRealExaminations] = useState<any[]>([]);
  const [papers, setPapers] = useState<ExamPaper[]>([]);
  const [loading, setLoading] = useState(!isMock);
  const [saving, setSaving] = useState(false);
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<AdminExamQuestionWithOptions | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const examinations = isMock ? mockExams : realExaminations;

  // Load examinations and papers on mount (real mode only)
  useEffect(() => {
    if (isMock) return;
    Promise.all([
      fetch('/api/admin/examinations').then((r) => r.json()),
      fetch('/api/admin/exam-papers').then((r) => r.json()),
    ])
      .then(([exams, paps]) => {
        setRealExaminations(Array.isArray(exams) ? exams : exams.examinations ?? []);
        setPapers(Array.isArray(paps) ? paps : paps.papers ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // When selectedExamId changes, find the paper and load questions (real mode only)
  useEffect(() => {
    if (isMock || !selectedExamId) return;
    const found = papers.find((p) => p.examinationId === selectedExamId) ?? null;
    Promise.resolve().then(() => {
      setPaper(found);
      if (found) {
        fetch(`/api/admin/exam-papers/${found.id}/questions`)
          .then((r) => r.json())
          .then((data) => setQuestions(Array.isArray(data) ? data : data.questions ?? []));
      } else {
        setQuestions([]);
      }
    });
  }, [selectedExamId, papers]);

  const computedTotalMarks = useMemo(
    () => questions.reduce((s, q) => s + Number(q.marks), 0),
    [questions]
  );

  const handleChange = (field: string, value: unknown) => {
    setPaper((prev) => (prev ? { ...prev, [field]: value } : null));
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      if (!paper && !selectedExamId) return;
      if (!paper) {
        const res = await fetch('/api/admin/exam-papers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ examinationId: selectedExamId, title: 'Untitled Paper', passingPercentage: 60, durationMinutes: 60, allowedAttempts: 1 }),
        });
        const data = await res.json();
        setPaper(data);
        setPapers((prev) => [...prev, data]);
      } else {
        const res = await fetch(`/api/admin/exam-papers/${paper.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paper),
        });
        const data = await res.json();
        setPaper(data);
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!paper) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/exam-papers/${paper.id}/publish`, { method: 'POST' });
      const data = await res.json();
      setPaper(data);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuestion = useCallback((saved: AdminExamQuestionWithOptions) => {
    setQuestions((prev) => {
      const idx = prev.findIndex((q) => q.id === saved.id);
      if (idx >= 0) return prev.map((q) => (q.id === saved.id ? saved : q));
      return [...prev, saved];
    });
  }, []);

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/exam-questions/${id}`, { method: 'DELETE' });
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleMoveUp = async (id: string) => {
    const idx = questions.findIndex((q) => q.id === id);
    if (idx <= 0) return;
    const a = questions[idx]; const b = questions[idx - 1];
    await Promise.all([
      fetch(`/api/admin/exam-questions/${a.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderIndex: b.orderIndex }) }),
      fetch(`/api/admin/exam-questions/${b.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderIndex: a.orderIndex }) }),
    ]);
    setQuestions((prev) => {
      const arr = [...prev];
      [arr[idx], arr[idx - 1]] = [{ ...arr[idx], orderIndex: arr[idx - 1].orderIndex }, { ...arr[idx - 1], orderIndex: arr[idx].orderIndex }];
      return arr;
    });
  };

  const handleMoveDown = async (id: string) => {
    const idx = questions.findIndex((q) => q.id === id);
    if (idx < 0 || idx >= questions.length - 1) return;
    const a = questions[idx]; const b = questions[idx + 1];
    await Promise.all([
      fetch(`/api/admin/exam-questions/${a.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderIndex: b.orderIndex }) }),
      fetch(`/api/admin/exam-questions/${b.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderIndex: a.orderIndex }) }),
    ]);
    setQuestions((prev) => {
      const arr = [...prev];
      [arr[idx], arr[idx + 1]] = [{ ...arr[idx], orderIndex: arr[idx + 1].orderIndex }, { ...arr[idx + 1], orderIndex: arr[idx].orderIndex }];
      return arr;
    });
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#737B75]">Loading…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Exam Builder</h1>
        <p className="text-sm text-[#525D56] mt-1">Build and manage question papers for written examinations.</p>
      </div>

      {isMock && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-3.5 text-xs text-[#525D56]">
          <strong className="text-[#173D35]">Demo mode:</strong> Exam builder displays mock data. API calls are disabled.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PaperSettingsPanel
          paper={paper}
          examinations={examinations}
          selectedExamId={selectedExamId}
          computedTotalMarks={computedTotalMarks}
          saving={saving}
          onExamSelect={setSelectedExamId}
          onChange={handleChange}
          onSaveDraft={handleSaveDraft}
          onPublish={handlePublish}
        />

        <div className="space-y-4">
          <QuestionList
            questions={questions}
            onAdd={() => { setEditingQuestion(null); setQuestionModalOpen(true); }}
            onEdit={(q) => { setEditingQuestion(q); setQuestionModalOpen(true); }}
            onDelete={handleDelete}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
          />

          {questions.length > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setPreviewOpen(true)}>
                <Eye className="w-4 h-4" />
                Preview Exam
              </Button>
            </div>
          )}
        </div>
      </div>

      <QuestionModal
        open={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        paperId={paper?.id ?? ''}
        question={editingQuestion}
        onSaved={handleSaveQuestion}
      />

      <ExamPreviewModal
        key={previewOpen ? 'open' : 'closed'}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        questions={questions}
        paper={paper}
      />
    </div>
  );
}

export default function ExamBuilderPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#737B75]">Loading…</div>}>
      <ExamBuilderInner />
    </Suspense>
  );
}
