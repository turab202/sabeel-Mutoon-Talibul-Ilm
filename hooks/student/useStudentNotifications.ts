'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useStudentNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ['student', 'notifications', unreadOnly],
    queryFn: () =>
      apiFetch<ApiNotificationRow[]>(
        `/api/student/notifications${unreadOnly ? '?unread=true' : ''}`,
      ),
  });
}
