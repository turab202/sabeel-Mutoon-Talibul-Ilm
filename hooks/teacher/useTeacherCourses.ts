'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiCourseRow } from '@/types/api';

export function useTeacherCourses() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'courses'],
    enabled: sessionReady,
    queryFn: () => apiFetch<ApiCourseRow[]>('/api/teacher/courses'),
  });
}
