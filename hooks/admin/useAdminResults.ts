'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiAdminResultRow } from '@/types/api';

export interface AdminResultFilters {
  batchId?: string;
  courseId?: string;
  status?: string;
}

export function useAdminResults(filters?: AdminResultFilters) {
  const { batchId, courseId, status } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'results', batchId ?? null, courseId ?? null, status ?? null],
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (courseId) params.set('courseId', courseId);
      if (status) params.set('status', status);
      const qs = params.toString();
      return apiFetch<ApiAdminResultRow[]>(`/api/admin/results${qs ? `?${qs}` : ''}`);
    },
  });
}
