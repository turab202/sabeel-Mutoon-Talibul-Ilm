'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonRow } from '@/types/api';

export function useAdminMutoon(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'mutoon'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiMutoonRow[]>('/api/admin/mutoon'),
  });
}
