'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatchWithScoring } from '@/types/api';

export function useTeacherBatches() {
  return useQuery({
    queryKey: ['teacher', 'batches'],
    queryFn: () => apiFetch<ApiBatchWithScoring[]>('/api/teacher/batches'),
  });
}
