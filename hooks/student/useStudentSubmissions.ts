'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiSubmission } from '@/types/api';

export function useStudentSubmissions() {
  return useQuery({
    queryKey: ['student', 'submissions'],
    queryFn: () => apiFetch<ApiSubmission[]>('/api/student/submissions'),
  });
}
