'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiSubmissionCountRow } from '@/types/api';

export function useAdminSubmissionCounts() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'submission-counts'],
    queryFn: () => apiFetch<ApiSubmissionCountRow[]>('/api/admin/submissions'),
  });
}
