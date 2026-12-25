'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiTeacherStudentRow } from '@/types/api';

interface UseTeacherStudentsOptions {
  enabled?: boolean;
}

export function useTeacherStudents(
  batchId?: string,
  options?: UseTeacherStudentsOptions,
) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'students', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiTeacherStudentRow[]>(
        `/api/teacher/students${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
    enabled: (options?.enabled ?? true) && sessionReady,
  });
}
