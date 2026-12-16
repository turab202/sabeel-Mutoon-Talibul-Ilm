'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentBatch } from '@/types/api';

export function useStudentBatch(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'batch'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiStudentBatch>('/api/student/batch'),
  });
}
