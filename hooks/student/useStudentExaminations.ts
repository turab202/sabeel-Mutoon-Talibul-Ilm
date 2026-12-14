'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentExaminationRow } from '@/types/api';

export function useStudentExaminations() {
  return useQuery({
    queryKey: ['student', 'examinations'],
    queryFn: () => apiFetch<ApiStudentExaminationRow[]>('/api/student/examinations'),
  });
}
