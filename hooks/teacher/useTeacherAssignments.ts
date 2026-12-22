'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiAssignment, ApiAssignmentCategory } from '@/types/api';

export interface TeacherAssignmentFilters {
  batchId?: string;
  category?: ApiAssignmentCategory;
  weekNumber?: number;
}

export function useTeacherAssignments(filters?: TeacherAssignmentFilters) {
  const { batchId, category, weekNumber } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'assignments', batchId ?? null, category ?? null, weekNumber ?? null],
    queryFn: () => {
      const params = new URLSearchParams();
      if (batchId) params.set('batchId', batchId);
      if (category) params.set('category', category);
      if (weekNumber !== undefined) params.set('weekNumber', String(weekNumber));
      const qs = params.toString();
      return apiFetch<ApiAssignment[]>(`/api/teacher/assignments${qs ? `?${qs}` : ''}`);
    },
  });
}
