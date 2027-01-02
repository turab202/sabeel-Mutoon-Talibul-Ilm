'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { QuerySkeleton } from '@/components/shared/AsyncState';
import { PaperSettingsPanel } from './PaperSettingsPanel';
import { QuestionList } from './QuestionList';
import { QuestionModal } from './QuestionModal';
import { ExamPreviewModal } from './ExamPreviewModal';
import { useExamBuilder } from './useExamBuilder';
import { AdminExamQuestionWithOptions } from '@/types/exam';

function ExamBuilderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlExamId = searchParams.get('examId');

  const {
    examinations, selectedExamId, setSelectedExamId,
    paper, savedPaperId, questions, computedTotalMarks, loading, saving, error,
    handleChange, handleSaveDraft, handlePublish,
    handleSaveQuestion, handleDelete, handleMoveUp, handleMoveDown,
  } = useExamBuilder(urlExamId);

  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<AdminExamQuestionWithOptions | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const publishAndReturnToExaminations = async () => {
    if (await handlePublish()) {
      router.push('/admin/examinations');
    }
  };

  if (loading) {
    return <div className="p-8 text-sm text-[#737B75]">Loading examinations…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Exam Builder</h1>
        <p className="text-sm text-[#525D56] mt-1">
          Build and manage question papers for written examinations. Select an examination, configure the paper settings, then add questions.
        </p>
      </div>

      {error && (
        <div role="alert" className="bg-[#FDF3F2] border border-[#F0C7C3] rounded-xl px-5 py-3.5 text-xs text-[#B42318]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PaperSettingsPanel
          paper={paper}
          savedPaperId={savedPaperId}
          examinations={examinations}
          selectedExamId={selectedExamId}
          computedTotalMarks={computedTotalMarks}
          saving={saving}
          onExamSelect={setSelectedExamId}
          onChange={handleChange}
          onSaveDraft={() => void handleSaveDraft()}
          onPublish={() => void publishAndReturnToExaminations()}
        />

        <div className="space-y-4">
          <QuestionList
            questions={questions}
            addDisabled={!savedPaperId}
            onAdd={() => { setEditingQuestion(null); setQuestionModalOpen(true); }}
            onEdit={(q) => { setEditingQuestion(q); setQuestionModalOpen(true); }}
            onDelete={(id) => void handleDelete(id)}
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
        paperId={savedPaperId ?? ''}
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
    <Suspense fallback={<QuerySkeleton text="Preparing the examination builder…" />}>
      <ExamBuilderInner />
    </Suspense>
  );
}
