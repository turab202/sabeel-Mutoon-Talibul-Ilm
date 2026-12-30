'use client';

import { useQuery } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { ApiIssuedCertificateRow } from '@/types/api';

export function useStudentCertificates() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'certificates'],
    queryFn: () => apiFetch<ApiIssuedCertificateRow[]>('/api/student/certificates'),
    enabled: sessionReady,
  });
}

export function useStudentCertificate(id: string | null) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['student', 'certificates', id],
    queryFn: () => apiFetch<ApiIssuedCertificateRow>(`/api/student/certificates/${id}`),
    enabled: sessionReady && !!id,
  });
}
