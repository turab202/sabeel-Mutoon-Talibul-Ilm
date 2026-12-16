'use client';

import React from 'react';
import { SubmissionCategoryWorkspace } from '@/features/student/SubmissionCategoryWorkspace';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function StudentNewMemorizationPage() {
  const batchQ = useStudentBatch({ enabled: !isMock });

  if (!isMock) {
    if (batchQ.error) {
      return <QueryError error={batchQ.error} onRetry={() => void batchQ.refetch()} />;
    }
    if (batchQ.isLoading) {
      return <QuerySkeleton text="Loading your New Memorization workspace…" />;
    }
    return <SubmissionCategoryWorkspace category="new_memorization" />;
  }

  return <SubmissionCategoryWorkspace category="new_memorization" />;
}
