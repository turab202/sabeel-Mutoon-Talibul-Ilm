'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentBatch } from '@/types/api';

export function useStudentBatch(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'batch'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiStudentBatch>('/api/student/batch'),
  });
}
