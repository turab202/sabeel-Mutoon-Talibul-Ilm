'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalSessionRow } from '@/types/api';

export interface AdminRecitalSessionFilters {
  batchId?: string;
  groupId?: string;
}

export function useAdminRecitalSessions(
  filters?: AdminRecitalSessionFilters,
  options?: { enabled?: boolean },
) {
  const { batchId, groupId } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'recital-sessions', batchId ?? null, groupId ?? null],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (groupId) params.set('groupId', groupId);
      const qs = params.toString();
      return apiFetch<ApiRecitalSessionRow[]>(`/api/admin/recital-sessions${qs ? `?${qs}` : ''}`);
    },
  });
}
