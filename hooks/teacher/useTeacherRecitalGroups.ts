'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalGroupRow } from '@/types/api';

export function useTeacherRecitalGroups() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'recital-groups'],
    queryFn: () => apiFetch<ApiRecitalGroupRow[]>('/api/teacher/recital-groups'),
  });
}
