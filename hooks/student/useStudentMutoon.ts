'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonProgress } from '@/types/api';

export function useStudentMutoon(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'mutoon'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiMutoonProgress>('/api/student/mutoon'),
  });
}
