'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useAdminNotifications() {
  return useQuery({
    queryKey: ['admin', 'notifications'],
    queryFn: () => apiFetch<ApiNotificationRow[]>('/api/admin/notifications'),
  });
}
