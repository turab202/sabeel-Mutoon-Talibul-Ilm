'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyPortionRow } from '@/types/api';

export function useStudentWeeklyPortions() {
  return useQuery({
    queryKey: ['student', 'weekly-portions'],
    queryFn: () => apiFetch<ApiWeeklyPortionRow[]>('/api/student/weekly-portions'),
  });
}
