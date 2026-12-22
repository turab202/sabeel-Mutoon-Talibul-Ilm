'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentResultRow } from '@/types/api';

export function useTeacherResults(batchId?: string, status?: string) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'results', batchId ?? 'all', status ?? 'all'],
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (status) params.set('status', status);
      const qs = params.toString();
      return apiFetch<ApiStudentResultRow[]>(`/api/teacher/results${qs ? `?${qs}` : ''}`);
    },
  });
}
