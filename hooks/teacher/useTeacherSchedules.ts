'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiScheduleEntry } from '@/types/api';

export function useTeacherSchedules(batchId?: string) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'schedules', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiScheduleEntry[]>(
        `/api/teacher/schedules${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
