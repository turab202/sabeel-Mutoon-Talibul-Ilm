'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentExaminationRow } from '@/types/api';

export function useStudentExaminations(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'examinations'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiStudentExaminationRow[]>('/api/student/examinations'),
  });
}
