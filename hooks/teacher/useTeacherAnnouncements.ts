'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiAnnouncementRow } from '@/types/api';

export function useTeacherAnnouncements() {
  return useQuery({
    queryKey: ['teacher', 'announcements'],
    queryFn: () => apiFetch<ApiAnnouncementRow[]>('/api/teacher/announcements'),
  });
}
