'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiAnnouncementRow } from '@/types/api';

export function useTeacherAnnouncements() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'announcements'],
    queryFn: () => apiFetch<ApiAnnouncementRow[]>('/api/teacher/announcements'),
  });
}
