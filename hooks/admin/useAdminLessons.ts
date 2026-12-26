'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiLessonRow, ApiLessonMaterialRow } from '@/types/api';

export function useAdminLessons(courseId?: string, options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'lessons', courseId ?? null],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () =>
      apiFetch<(ApiLessonRow & { materials: ApiLessonMaterialRow[] })[]>(
        `/api/admin/lessons${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`,
      ),
  });
}
