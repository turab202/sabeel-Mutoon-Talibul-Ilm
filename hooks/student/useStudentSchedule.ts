'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiScheduleEntry } from '@/types/api';

export function useStudentSchedule() {
  return useQuery({
    queryKey: ['student', 'schedule'],
    queryFn: () => apiFetch<ApiScheduleEntry[]>('/api/student/schedule'),
  });
}
