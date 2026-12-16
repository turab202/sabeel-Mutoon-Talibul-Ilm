'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyPortionRow } from '@/types/api';

export function useStudentWeeklyPortions(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'weekly-portions'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiWeeklyPortionRow[]>('/api/student/weekly-portions'),
  });
}
