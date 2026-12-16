'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyResultRow } from '@/types/api';

export function useStudentWeeklyResults(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'weekly-results'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiWeeklyResultRow[]>('/api/student/weekly-results'),
  });
}
