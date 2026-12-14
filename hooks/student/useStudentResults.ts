'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentResultRow } from '@/types/api';

export function useStudentResults() {
  return useQuery({
    queryKey: ['student', 'results'],
    queryFn: () => apiFetch<ApiStudentResultRow[]>('/api/student/results'),
  });
}
