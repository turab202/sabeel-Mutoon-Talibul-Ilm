'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiSettingsRow } from '@/types/api';

// Singleton platform row is read live from the DB — keep staleTime at zero.
export function useAdminSettings(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'settings'],
    staleTime: 0,
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiSettingsRow>('/api/admin/settings'),
  });
}
