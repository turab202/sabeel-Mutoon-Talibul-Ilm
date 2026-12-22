'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatchWithScoring } from '@/types/api';

export function useTeacherBatches() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'batches'],
    queryFn: () => apiFetch<ApiBatchWithScoring[]>('/api/teacher/batches'),
  });
}
