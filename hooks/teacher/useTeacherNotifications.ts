'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useTeacherNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ['teacher', 'notifications', unreadOnly],
    queryFn: () =>
      apiFetch<ApiNotificationRow[]>(
        `/api/teacher/notifications${unreadOnly ? '?unread=true' : ''}`,
      ),
  });
}
