'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiAnnouncementRow } from '@/types/api';

export interface AdminAnnouncementFilters {
  audience?: string;
  batchId?: string;
  archived?: boolean;
}

export function useAdminAnnouncements(
  filters?: AdminAnnouncementFilters,
  options?: { enabled?: boolean },
) {
  const { audience, batchId, archived } = filters ?? {};
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'announcements', audience ?? null, batchId ?? null, archived ?? null],
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (audience) params.set('audience', audience);
      if (batchId) params.set('batchId', batchId);
      if (archived === false) params.set('archived', 'false');
      const qs = params.toString();
      return apiFetch<ApiAnnouncementRow[]>(`/api/admin/announcements${qs ? `?${qs}` : ''}`);
    },
  });
}
