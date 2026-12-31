'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type { OnboardingFormConfiguration } from '@/lib/registration-config';

export interface ApiRegistrationFormBatch {
  id: string;
  code: string;
  name: string;
  status: string;
  bannerImageUrl?: string | null;
  recitalSlotOptions?: unknown;
  curriculumTexts?: string[] | null;
}

export interface ApiRegistrationForm {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  instructions: string | null;
  formType: 'existing_student_onboarding' | 'new_admission';
  status: 'draft' | 'published' | 'closed';
  opensAt: string | null;
  closesAt: string | null;
  configuration: unknown;
  onboardingConfiguration?: OnboardingFormConfiguration | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  batches: ApiRegistrationFormBatch[];
  submissionCount: number;
}

export interface CreateFormPayload {
  title: string;
  formType: 'existing_student_onboarding' | 'new_admission';
  description?: string;
  instructions?: string;
  batchIds?: string[];
  opensAt?: string;
  closesAt?: string;
  configuration?: unknown;
  onboardingConfiguration?: OnboardingFormConfiguration | null;
}

export interface UpdateFormPayload {
  id: string;
  title?: string;
  formType?: 'existing_student_onboarding' | 'new_admission';
  description?: string;
  instructions?: string;
  batchIds?: string[];
  opensAt?: string;
  closesAt?: string;
  configuration?: unknown;
  onboardingConfiguration?: OnboardingFormConfiguration | null;
}

const QUERY_KEY = ['admin', 'registration-forms'] as const;

export function useAdminRegistrationForms(options?: { enabled?: boolean }) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: QUERY_KEY,
    enabled: (options?.enabled ?? true) && sessionReady,
    queryFn: () => apiFetch<ApiRegistrationForm[]>('/api/admin/registration-forms'),
  });
}

export function useAdminRegistrationFormsMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });

  const create = useMutation({
    mutationFn: (payload: CreateFormPayload) =>
      apiFetch<ApiRegistrationForm>('/api/admin/registration-forms', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => void invalidate(),
  });

  const update = useMutation({
    mutationFn: ({ id, ...payload }: UpdateFormPayload) =>
      apiFetch<ApiRegistrationForm>(`/api/admin/registration-forms/${id}`, {
        method: 'PUT',
        body: payload,
      }),
    onSuccess: () => void invalidate(),
  });

  const publish = useMutation({
    mutationFn: (id: string) =>
      apiFetch<ApiRegistrationForm>(`/api/admin/registration-forms/${id}/publish`, {
        method: 'POST',
      }),
    onSuccess: () => void invalidate(),
  });

  const close = useMutation({
    mutationFn: (id: string) =>
      apiFetch<ApiRegistrationForm>(`/api/admin/registration-forms/${id}/close`, {
        method: 'POST',
      }),
    onSuccess: () => void invalidate(),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) =>
      apiFetch<ApiRegistrationForm>(`/api/admin/registration-forms/${id}/duplicate`, {
        method: 'POST',
      }),
    onSuccess: () => void invalidate(),
  });

  const deleteForm = useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/admin/registration-forms/${id}`, { method: 'DELETE' }),
    onSuccess: () => void invalidate(),
  });

  return { create, update, publish, close, duplicate, deleteForm };
}
