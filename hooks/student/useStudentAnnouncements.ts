'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiAnnouncementRow } from '@/types/api';

export function useStudentAnnouncements(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'announcements'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiAnnouncementRow[]>('/api/student/announcements'),
  });
}
