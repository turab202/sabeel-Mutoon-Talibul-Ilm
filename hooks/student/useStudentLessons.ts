'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentLessonRow } from '@/types/api';

export function useStudentLessons(courseId?: string | null) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'lessons', courseId ?? null],
    enabled: Boolean(courseId),
    queryFn: () => apiFetch<ApiStudentLessonRow[]>(`/api/student/lessons/${courseId}`),
  });
}
