'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiWeeklyPortionRow } from '@/types/api';

// Backs the admin materials page alongside /api/admin/lessons.
export function useAdminWeeklyPortions(batchId?: string) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'weekly-portions', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiWeeklyPortionRow[]>(
        `/api/admin/weekly-portions${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
