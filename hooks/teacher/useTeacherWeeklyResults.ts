'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyResultRow } from '@/types/api';

export interface TeacherWeeklyResultFilters {
  batchId?: string;
  weekNumber?: number;
  status?: string;
}

export function useTeacherWeeklyResults(filters?: TeacherWeeklyResultFilters) {
  const { batchId, weekNumber, status } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'weekly-results', batchId ?? null, weekNumber ?? null, status ?? null],
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (weekNumber !== undefined) params.set('weekNumber', String(weekNumber));
      if (status) params.set('status', status);
      const qs = params.toString();
      return apiFetch<ApiWeeklyResultRow[]>(`/api/teacher/weekly-results${qs ? `?${qs}` : ''}`);
    },
  });
}
