'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiRegistrationRow } from '@/types/api';

export interface RegistrationsPage {
  data: ApiRegistrationRow[];
  total: number;
  limit: number;
  offset: number;
}

export function useAdminRegistrations(
  status?: string,
  options?: { enabled?: boolean; limit?: number; offset?: number },
) {
  const sessionReady = useSessionGate();
  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;
  return useQuery({
    queryKey: ['admin', 'registrations', status ?? 'all', limit, offset],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      params.set('limit', String(limit));
      params.set('offset', String(offset));
      return apiFetch<RegistrationsPage>(`/api/admin/registrations?${params.toString()}`);
    },
  });
}
