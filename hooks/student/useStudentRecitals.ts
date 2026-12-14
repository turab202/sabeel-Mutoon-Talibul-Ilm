'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentRecitalRow } from '@/types/api';

export function useStudentRecitals() {
  return useQuery({
    queryKey: ['student', 'recitals'],
    queryFn: () => apiFetch<ApiStudentRecitalRow[]>('/api/student/recitals'),
  });
}
