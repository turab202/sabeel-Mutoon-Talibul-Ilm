'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiReportsResponse } from '@/types/api';

export function useAdminReports() {
  return useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: () => apiFetch<ApiReportsResponse>('/api/admin/reports'),
  });
}
