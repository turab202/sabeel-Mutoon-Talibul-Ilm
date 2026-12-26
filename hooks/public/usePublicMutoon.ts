'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiMutoonRow } from '@/types/api';

export function usePublicMutoon() {
  return useQuery({
    queryKey: ['public', 'mutoon'],
    queryFn: () =>
      apiFetch<ApiMutoonRow[]>('/api/public/mutoon', { skipAuth: true }),
  });
}
