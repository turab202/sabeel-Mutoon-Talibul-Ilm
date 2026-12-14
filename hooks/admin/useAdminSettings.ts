'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiSettingsRow } from '@/types/api';

// Singleton platform row is read live from the DB — keep staleTime at zero.
export function useAdminSettings() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    staleTime: 0,
    queryFn: () => apiFetch<ApiSettingsRow>('/api/admin/settings'),
  });
}
