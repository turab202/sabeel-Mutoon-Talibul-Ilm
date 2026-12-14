'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiCourseRow } from '@/types/api';

export function useAdminCourses(batchId?: string) {
  return useQuery({
    queryKey: ['admin', 'courses', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiCourseRow[]>(
        `/api/admin/courses${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
