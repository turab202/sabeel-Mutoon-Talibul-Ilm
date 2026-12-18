'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatch } from '@/types/api';

export function useAdminBatches(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'batches'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiBatch[]>('/api/admin/batches'),
  });
}
