'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiSubmission } from '@/types/api';

export function useStudentSubmissions(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'submissions'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiSubmission[]>('/api/student/submissions'),
  });
}
