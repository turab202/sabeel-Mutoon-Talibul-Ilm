'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonRow } from '@/types/api';

export function useAdminMutoon() {
  return useQuery({
    queryKey: ['admin', 'mutoon'],
    queryFn: () => apiFetch<ApiMutoonRow[]>('/api/admin/mutoon'),
  });
}
