'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiAdminTeacherRow } from '@/types/api';

export function useAdminTeachers() {
  return useQuery({
    queryKey: ['admin', 'teachers'],
    queryFn: () => apiFetch<ApiAdminTeacherRow[]>('/api/admin/teachers'),
  });
}
