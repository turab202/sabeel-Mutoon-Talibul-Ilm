'use client';

import React from 'react';
import { MutoonLessonReader } from '@/features/student/MutoonLessonReader';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentWeeklyPortions } from '@/hooks/student/useStudentWeeklyPortions';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function StudentMaterialsPage() {
  const { activeStudentBatch } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const portionsQ = useStudentWeeklyPortions({ enabled: !isMock });

  if (!isMock) {
    const realError = batchQ.error ?? portionsQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void portionsQ.refetch()} />;
    }
    if (batchQ.isLoading || portionsQ.isLoading) {
      return <QuerySkeleton text="Loading your learning materials…" />;
    }
    return <MutoonLessonReader />;
  }

  return <MutoonLessonReader key={activeStudentBatch.id} />;
}
