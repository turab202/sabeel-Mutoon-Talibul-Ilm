'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiReportsResponse } from '@/types/api';

export function useAdminReports() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: () => apiFetch<ApiReportsResponse>('/api/admin/reports'),
  });
}
