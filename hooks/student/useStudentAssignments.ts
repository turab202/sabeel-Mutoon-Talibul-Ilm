'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiStudentAssignment } from '@/types/api';

export interface StudentAssignmentsFilters {
  date?: string;
  week?: number;
  /** Ask the API to resolve the batch's latest published week server-side. */
  latestWeek?: boolean;
  /** Demo builds keep queries disabled so no network call is attempted. */
  enabled?: boolean;
}

// Route params are `date` and `week` (see app/api/student/assignments).
export function useStudentAssignments(filters?: StudentAssignmentsFilters) {
  const { date, week, latestWeek, enabled } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'assignments', date ?? null, week ?? null, latestWeek ?? null],
    enabled: enabled ?? true,
    queryFn: () => {
      const params = new URLSearchParams();
      if (date) params.set('date', date);
      if (week !== undefined) params.set('week', String(week));
      if (latestWeek) params.set('latestWeek', 'true');
      const qs = params.toString();
      return apiFetch<ApiStudentAssignment[]>(`/api/student/assignments${qs ? `?${qs}` : ''}`);
    },
  });
}
