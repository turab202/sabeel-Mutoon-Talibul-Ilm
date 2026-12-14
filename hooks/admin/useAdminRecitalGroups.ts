'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalGroupRow } from '@/types/api';

export function useAdminRecitalGroups() {
  return useQuery({
    queryKey: ['admin', 'recital-groups'],
    queryFn: () => apiFetch<ApiRecitalGroupRow[]>('/api/admin/recital-groups'),
  });
}
