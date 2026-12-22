'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonRow } from '@/types/api';

export function useAdminMutoon(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'mutoon'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiMutoonRow[]>('/api/admin/mutoon'),
  });
}
