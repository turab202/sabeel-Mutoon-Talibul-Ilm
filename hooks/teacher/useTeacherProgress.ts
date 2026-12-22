'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiProgressResponse, ApiTeacherProgressFilters } from '@/types/api';

export function useTeacherProgress(filters?: ApiTeacherProgressFilters) {
  const { batchId, search, performance, sort, page, pageSize } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: [
      'teacher', 'progress',
      batchId ?? 'all', search ?? '', performance ?? 'all', sort ?? 'name_asc', page ?? 1, pageSize ?? 15,
    ],
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (search) params.set('search', search);
      if (performance) params.set('performance', performance);
      if (sort) params.set('sort', sort);
      if (page !== undefined) params.set('page', String(page));
      if (pageSize !== undefined) params.set('pageSize', String(pageSize));
      const qs = params.toString();
      return apiFetch<ApiProgressResponse>(`/api/teacher/progress${qs ? `?${qs}` : ''}`);
    },
  });
}
