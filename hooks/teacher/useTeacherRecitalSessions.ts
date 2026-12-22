'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalSessionRow } from '@/types/api';

export function useTeacherRecitalSessions() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['teacher', 'recital-sessions'],
    queryFn: () => apiFetch<ApiRecitalSessionRow[]>('/api/teacher/recital-sessions'),
  });
}
