'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { useSessionGate } from '@/lib/use-session-gate';
import type { ApiAdminStudentRow } from '@/types/api';

export interface AdminStudentFilters {
  batchId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export interface AdminStudentsPage {
  data: ApiAdminStudentRow[];
  total: number;
  limit: number;
  offset: number;
}

export function useAdminStudents(
  filters?: AdminStudentFilters,
  options?: { enabled?: boolean },
) {
  const sessionReady = useSessionGate();
  const { batchId, status, limit = 100, offset = 0 } = filters ?? {};
  return useQuery({
    queryKey: ['admin', 'students', batchId ?? null, status ?? null, limit, offset],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (status) params.set('status', status);
      params.set('limit', String(limit));
      params.set('offset', String(offset));
      return apiFetch<AdminStudentsPage>(`/api/admin/students?${params.toString()}`);
    },
  });
}
