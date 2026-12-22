'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiCourseRow } from '@/types/api';

export function useStudentCourses(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'courses'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiCourseRow[]>('/api/student/courses'),
  });
}
