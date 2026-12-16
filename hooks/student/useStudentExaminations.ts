'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentExaminationRow } from '@/types/api';

export function useStudentExaminations(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'examinations'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiStudentExaminationRow[]>('/api/student/examinations'),
  });
}
