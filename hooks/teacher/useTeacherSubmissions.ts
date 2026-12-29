'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiAssignmentCategory, ApiTeacherSubmissionRow } from '@/types/api';

export interface TeacherSubmissionsFilters {
  batchId?: string;
  category?: ApiAssignmentCategory;
  date?: string;
  status?: 'all' | 'submitted' | 'not_submitted';
}

export function useTeacherSubmissions(filters?: TeacherSubmissionsFilters) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: [
      'teacher',
      'submissions',
      filters?.batchId ?? null,
      filters?.category ?? null,
      filters?.date ?? null,
      filters?.status ?? null,
    ],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters?.batchId) params.set('batchId', filters.batchId);
      if (filters?.category) params.set('category', filters.category);
      if (filters?.date) params.set('date', filters.date);
      if (filters?.status) params.set('status', filters.status);
      const qs = params.toString();
      return apiFetch<ApiTeacherSubmissionRow[]>(
        `/api/teacher/submissions${qs ? `?${qs}` : ''}`,
      );
    },
    enabled: sessionReady,
  });
}
