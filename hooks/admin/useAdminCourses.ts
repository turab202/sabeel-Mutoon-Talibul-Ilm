'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiCourseRow } from '@/types/api';

export function useAdminCourses(batchId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'courses', batchId ?? 'all'],
    enabled: options?.enabled ?? true,
    queryFn: () =>
      apiFetch<ApiCourseRow[]>(
        `/api/admin/courses${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
