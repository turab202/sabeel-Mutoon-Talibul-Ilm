'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { useSessionGate } from '@/lib/use-session-gate';
import type { ApiAdminStudentRow } from '@/types/api';

export interface AdminStudentFilters {
  batchId?: string;
  status?: string;
}

export function useAdminStudents(
  filters?: AdminStudentFilters,
  options?: { enabled?: boolean },
) {
  const sessionReady = useSessionGate();
  const { batchId, status } = filters ?? {};
  return useQuery({
    queryKey: ['admin', 'students', batchId ?? null, status ?? null],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (status) params.set('status', status);
      const qs = params.toString();
      return apiFetch<ApiAdminStudentRow[]>(`/api/admin/students${qs ? `?${qs}` : ''}`);
    },
  });
}
