'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionGate } from '@/lib/use-session-gate';
import { apiFetch } from '@/lib/api-client';
import type {
  ApiCertificateTemplateRow,
  ApiIssuedCertificateRow,
  ApiCertificateEligibleStudent,
} from '@/types/api';

// ── Templates ────────────────────────────────────────────────────────────────

export function useAdminCertificateTemplates() {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'certificate-templates'],
    queryFn: () => apiFetch<ApiCertificateTemplateRow[]>('/api/admin/certificates'),
    enabled: sessionReady,
  });
}

export function useAdminCertificateTemplate(id: string | null) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'certificate-templates', id],
    queryFn: () => apiFetch<ApiCertificateTemplateRow>(`/api/admin/certificates/${id}`),
    enabled: sessionReady && !!id,
  });
}

export function useCreateCertificateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<ApiCertificateTemplateRow>) =>
      apiFetch<ApiCertificateTemplateRow>('/api/admin/certificates', { method: 'POST', body }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'certificate-templates'] }),
  });
}

export function useUpdateCertificateTemplate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<ApiCertificateTemplateRow>) =>
      apiFetch<ApiCertificateTemplateRow>(`/api/admin/certificates/${id}`, { method: 'PATCH', body }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'certificate-templates'] }),
  });
}

export function useDuplicateCertificateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ApiCertificateTemplateRow>(`/api/admin/certificates/${id}/duplicate`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'certificate-templates'] }),
  });
}

export function useArchiveCertificateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ archived: boolean }>(`/api/admin/certificates/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'certificate-templates'] }),
  });
}

// ── Eligibility ──────────────────────────────────────────────────────────────

export function useCertificateEligibility(templateId: string | null, batchId?: string) {
  const sessionReady = useSessionGate();
  return useQuery({
    queryKey: ['admin', 'certificate-eligibility', templateId, batchId ?? null],
    queryFn: () => {
      const qs = batchId ? `?batchId=${batchId}` : '';
      return apiFetch<ApiCertificateEligibleStudent[]>(
        `/api/admin/certificates/${templateId}/eligibility${qs}`,
      );
    },
    enabled: sessionReady && !!templateId,
  });
}

// ── Issuance ─────────────────────────────────────────────────────────────────

export function useIssueCertificates(templateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { studentIds: string[]; issueDate: string; publish?: boolean }) =>
      apiFetch<{ issued: number; skipped: number; certificates: ApiIssuedCertificateRow[] }>(
        `/api/admin/certificates/${templateId}/issue`,
        { method: 'POST', body },
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'issued-certificates'] });
      void qc.invalidateQueries({ queryKey: ['admin', 'certificate-eligibility', templateId] });
    },
  });
}

// ── Issued certificates ──────────────────────────────────────────────────────

export function useAdminIssuedCertificates(filters?: {
  batchId?: string;
  templateId?: string;
  status?: string;
  search?: string;
}) {
  const sessionReady = useSessionGate();
  const { batchId, templateId, status, search } = filters ?? {};
  return useQuery({
    queryKey: ['admin', 'issued-certificates', batchId ?? null, templateId ?? null, status ?? null, search ?? null],
    queryFn: () => {
      const p = new URLSearchParams();
      if (batchId) p.set('batchId', batchId);
      if (templateId) p.set('templateId', templateId);
      if (status) p.set('status', status);
      if (search) p.set('search', search);
      const qs = p.toString();
      return apiFetch<ApiIssuedCertificateRow[]>(`/api/admin/issued-certificates${qs ? `?${qs}` : ''}`);
    },
    enabled: sessionReady,
  });
}

export function usePublishCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ApiIssuedCertificateRow>(`/api/admin/issued-certificates/${id}/publish`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'issued-certificates'] }),
  });
}

export function useRevokeCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch<ApiIssuedCertificateRow>(`/api/admin/issued-certificates/${id}/revoke`, {
        method: 'POST',
        body: { reason },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'issued-certificates'] }),
  });
}

export function useResetBuiltinTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, builtinId }: { templateId: string; builtinId: string }) =>
      apiFetch<{ reset: boolean; template: ApiCertificateTemplateRow }>(
        '/api/admin/certificates/reset-builtin',
        { method: 'POST', body: { templateId, builtinId } },
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin', 'certificate-templates'] }),
  });
}
