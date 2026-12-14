'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentLessonRow } from '@/types/api';

export function useStudentLessons(courseId?: string | null) {
  return useQuery({
    queryKey: ['student', 'lessons', courseId ?? null],
    enabled: Boolean(courseId),
    queryFn: () => apiFetch<ApiStudentLessonRow[]>(`/api/student/lessons/${courseId}`),
  });
}
