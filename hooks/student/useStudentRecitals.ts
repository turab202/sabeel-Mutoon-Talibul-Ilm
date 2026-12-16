'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentRecitalRow } from '@/types/api';

export function useStudentRecitals(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'recitals'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiStudentRecitalRow[]>('/api/student/recitals'),
  });
}
