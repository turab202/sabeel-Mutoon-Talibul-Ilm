'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useAdminNotifications(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'notifications'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiNotificationRow[]>('/api/admin/notifications'),
  });
}
