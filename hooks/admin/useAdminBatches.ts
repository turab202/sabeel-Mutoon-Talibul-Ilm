'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatch } from '@/types/api';

export function useAdminBatches() {
  return useQuery({
    queryKey: ['admin', 'batches'],
    queryFn: () => apiFetch<ApiBatch[]>('/api/admin/batches'),
  });
}
