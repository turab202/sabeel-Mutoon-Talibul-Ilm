'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiSubmissionCountRow } from '@/types/api';

export function useAdminSubmissionCounts() {
  return useQuery({
    queryKey: ['admin', 'submission-counts'],
    queryFn: () => apiFetch<ApiSubmissionCountRow[]>('/api/admin/submissions'),
  });
}
