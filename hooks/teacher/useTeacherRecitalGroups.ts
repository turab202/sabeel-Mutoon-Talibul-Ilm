'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiRecitalGroupRow } from '@/types/api';

export function useTeacherRecitalGroups() {
  return useQuery({
    queryKey: ['teacher', 'recital-groups'],
    queryFn: () => apiFetch<ApiRecitalGroupRow[]>('/api/teacher/recital-groups'),
  });
}
