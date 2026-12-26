'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import { useSessionGate } from '@/lib/use-session-gate';

export interface ApiProgram {
  id: string;
  name: string;
  arabicName: string;
  description: string;
}

export function useAdminPrograms(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'programs'],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiProgram[]>('/api/admin/programs'),
  });
}
