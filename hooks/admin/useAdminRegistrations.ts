'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiRegistrationRow } from '@/types/api';

export function useAdminRegistrations(status?: string, options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'registrations', status ?? 'all'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () =>
      apiFetch<ApiRegistrationRow[]>(
        `/api/admin/registrations${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      ),
  });
}
