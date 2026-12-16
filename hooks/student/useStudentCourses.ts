'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiCourseRow } from '@/types/api';

export function useStudentCourses(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['student', 'courses'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiCourseRow[]>('/api/student/courses'),
  });
}
