'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentAssignment } from '@/types/api';

export interface StudentAssignmentsFilters {
  date?: string;
  week?: number;
}

// Route params are `date` and `week` (see app/api/student/assignments).
export function useStudentAssignments(filters?: StudentAssignmentsFilters) {
  const { date, week } = filters ?? {};
  return useQuery({
    queryKey: ['student', 'assignments', date ?? null, week ?? null],
    queryFn: () => {
      const params = new URLSearchParams();
      if (date) params.set('date', date);
      if (week !== undefined) params.set('week', String(week));
      const qs = params.toString();
      return apiFetch<ApiStudentAssignment[]>(`/api/student/assignments${qs ? `?${qs}` : ''}`);
    },
  });
}
