'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiScheduleEntry } from '@/types/api';

export function useAdminSchedules(batchId?: string) {
  return useQuery({
    queryKey: ['admin', 'schedules', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiScheduleEntry[]>(
        `/api/admin/schedules${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
