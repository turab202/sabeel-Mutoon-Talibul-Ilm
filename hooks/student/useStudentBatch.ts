'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentBatch } from '@/types/api';

export function useStudentBatch() {
  return useQuery({
    queryKey: ['student', 'batch'],
    queryFn: () => apiFetch<ApiStudentBatch>('/api/student/batch'),
  });
}
