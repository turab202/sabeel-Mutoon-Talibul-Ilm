'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonProgress } from '@/types/api';

export function useStudentMutoon() {
  return useQuery({
    queryKey: ['student', 'mutoon'],
    queryFn: () => apiFetch<ApiMutoonProgress>('/api/student/mutoon'),
  });
}
