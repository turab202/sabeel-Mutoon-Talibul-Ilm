'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiPermissionRow } from '@/types/api';

export function useAdminPermissions(userId?: string) {
  return useQuery({
    queryKey: ['admin', 'permissions', userId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiPermissionRow[]>(
        `/api/admin/permissions${userId ? `?userId=${encodeURIComponent(userId)}` : ''}`,
      ),
  });
}
