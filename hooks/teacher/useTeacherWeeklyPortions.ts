'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyPortionRow } from '@/types/api';

export function useTeacherWeeklyPortions() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'weekly-portions'],
    queryFn: () => apiFetch<ApiWeeklyPortionRow[]>('/api/teacher/weekly-portions'),
  });
}
