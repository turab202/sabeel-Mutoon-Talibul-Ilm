'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiProfileRow } from '@/types/api';

export function useStudentProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'profile'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiProfileRow>('/api/student/profile'),
  });
}
