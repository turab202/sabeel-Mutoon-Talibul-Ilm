'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useTeacherNotifications(
  unreadOnly = false,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['teacher', 'notifications', unreadOnly],
    enabled: options?.enabled ?? true,
    queryFn: () =>
      apiFetch<ApiNotificationRow[]>(
        `/api/teacher/notifications${unreadOnly ? '?unread=true' : ''}`,
      ),
  });
}
