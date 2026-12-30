'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonRow } from '@/types/api';

export function useTeacherMutoon() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'mutoon'],
    enabled: sessionReady,
    queryFn: () => apiFetch<ApiMutoonRow[]>('/api/teacher/mutoon'),
  });
}
