'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalGroupRow } from '@/types/api';

export function useAdminRecitalGroups(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'recital-groups'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiRecitalGroupRow[]>('/api/admin/recital-groups'),
  });
}
