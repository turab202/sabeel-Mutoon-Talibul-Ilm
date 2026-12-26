'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatch } from '@/types/api';

export function usePublicBatches(status: 'enrolling' | 'active' | 'all' = 'all') {
  return useQuery({
    queryKey: ['public', 'batches', status],
    queryFn: () =>
      apiFetch<ApiBatch[]>(`/api/public/batches?status=${status}`, { skipAuth: true }),
  });
}
