'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiScheduleEntry } from '@/types/api';

export function useStudentSchedule(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'schedule'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiScheduleEntry[]>('/api/student/schedule'),
  });
}
