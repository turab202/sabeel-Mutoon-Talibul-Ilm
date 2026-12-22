'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiProfileRow } from '@/types/api';

export function useStudentProfile(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'profile'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiProfileRow>('/api/student/profile'),
  });
}
