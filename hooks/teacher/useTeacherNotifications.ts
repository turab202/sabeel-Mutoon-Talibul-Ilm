'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiNotificationRow } from '@/types/api';

export function useTeacherNotifications(
  unreadOnly = false,
  options?: { enabled?: boolean },
) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'notifications', unreadOnly],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () =>
      apiFetch<ApiNotificationRow[]>(
        `/api/teacher/notifications${unreadOnly ? '?unread=true' : ''}`,
      ),
  });
}
