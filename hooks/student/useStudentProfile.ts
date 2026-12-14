'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiProfileRow } from '@/types/api';

export function useStudentProfile() {
  return useQuery({
    queryKey: ['student', 'profile'],
    queryFn: () => apiFetch<ApiProfileRow>('/api/student/profile'),
  });
}
