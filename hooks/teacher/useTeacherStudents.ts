'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiTeacherStudentRow } from '@/types/api';

export function useTeacherStudents(batchId?: string) {
  return useQuery({
    queryKey: ['teacher', 'students', batchId ?? 'all'],
    queryFn: () =>
      apiFetch<ApiTeacherStudentRow[]>(
        `/api/teacher/students${batchId ? `?batchId=${encodeURIComponent(batchId)}` : ''}`,
      ),
  });
}
