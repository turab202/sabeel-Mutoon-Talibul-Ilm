'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';

export interface ApiTeacherProfileRow {
  id: string;
  email: string;
  fullName: string;
  title: string;
  timeZone: string;
  focusDisciplines: string[];
}

export function useTeacherProfile(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'profile'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiTeacherProfileRow>('/api/teacher/profile'),
  });
}
