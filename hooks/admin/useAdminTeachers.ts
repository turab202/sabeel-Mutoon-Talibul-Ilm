'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiAdminTeacherRow } from '@/types/api';

export function useAdminTeachers(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'teachers'],
    enabled: options?.enabled ?? true,
    queryFn: () => apiFetch<ApiAdminTeacherRow[]>('/api/admin/teachers'),
  });
}
