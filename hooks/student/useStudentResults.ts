'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentResultRow } from '@/types/api';

export function useStudentResults(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'results'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiStudentResultRow[]>('/api/student/results'),
  });
}
