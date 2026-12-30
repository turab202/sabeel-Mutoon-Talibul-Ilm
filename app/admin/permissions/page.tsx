'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Plus,
  Shield,
  ShieldOff,
  Users,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { apiFetch } from '@/lib/api-client';
import { useSessionGate } from '@/lib/use-session-gate';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Permission metadata ───────────────────────────────────────────────────────
const PERMISSION_META: Record<string, { label: string; description: string; color: string }> = {
  manage_users:             { label: 'Manage Users',          description: 'Create and manage students, teachers, and admin accounts', color: 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]' },
  manage_batches:           { label: 'Manage Batches',        description: 'Create and configure batches and scoring settings', color: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]' },
  manage_curriculum:        { label: 'Manage Curriculum',     description: 'Add and edit Mutoon, courses, lessons, and assignments', color: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]' },
  manage_platform_settings: { label: 'Platform Settings',     description: 'Configure global program settings', color: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]' },
  manage_examinations:      { label: 'Manage Examinations',   description: 'Create, configure, and publish examinations', color: 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]' },
  conduct_recitals:         { label: 'Conduct Recitals',      description: 'Record student participation in live Zoom recitals', color: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  conduct_oral_exams:       { label: 'Conduct Oral Exams',    description: 'Submit marks for oral examinations', color: 'bg-[#F0FDF4] text-[#166534] border-[#86EFAC]' },
  view_all_results:         { label: 'View All Results',      description: 'Access results across all batches', color: 'bg-[#FEFCE8] text-[#854D0E] border-[#FEF08A]' },
  publish_results:          { label: 'Publish Results',       description: 'Release final results to students', color: 'bg-[#F0FDF4] text-[#14532D] border-[#4ADE80]' },
  grant_permissions:        { label: 'Grant Permissions',     description: 'Manage permissions for other admin accounts', color: 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]' },
};

const PERMISSIONS = Object.keys(PERMISSION_META);

interface PermissionRow {
  id: string;
  userId: string;
  permission: string;
  batchId: string | null;
  grantedBy: string;
  grantedAt: string;
  revokedAt: string | null;
  fullName: string;
  email: string;
}

interface AdminUser { id: string; fullName: string; email: string; }

// ── Permission badge ──────────────────────────────────────────────────────────
function PermBadge({ permission }: { permission: string }) {
  const meta = PERMISSION_META[permission];
  if (!meta) return <span className="text-xs">{permission}</span>;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${meta.color}`}>
      {meta.label}
    </span>
  );
}

// ── Real mode inner component ─────────────────────────────────────────────────
function RealPermissionsPage() {
  const sessionReady = useSessionGate();
  const queryClient = useQueryClient();

  const grantsQuery = useQuery({
    queryKey: ['admin', 'permissions'],
    enabled: sessionReady,
    queryFn: () => apiFetch<PermissionRow[]>('/api/admin/permissions'),
  });

  const adminsQuery = useQuery({
    queryKey: ['admin', 'admins'],
    enabled: sessionReady,
    queryFn: () => apiFetch<AdminUser[]>('/api/admin/admins'),
  });

  // Get unique admins from grants
  const adminsFromGrants = useMemo(() => {
    const grants = grantsQuery.data ?? [];
    const map = new Map<string, AdminUser>();
    for (const g of grants) {
      if (!map.has(g.userId)) map.set(g.userId, { id: g.userId, fullName: g.fullName, email: g.email });
    }
    return Array.from(map.values());
  }, [grantsQuery.data]);

  // Create admin modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createEmail, setCreateEmail] = useState('');
  const [createName, setCreateName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSaving, setCreateSaving] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{ email: string; tempPassword: string } | null>(null);

  // Grant permission modal
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState('');
  const [grantPermission, setGrantPermission] = useState('conduct_recitals');
  const [grantBatchId, setGrantBatchId] = useState('');
  const [grantError, setGrantError] = useState<string | null>(null);
  const [grantSaving, setGrantSaving] = useState(false);

  // Batches for scope selector
  const batchesQuery = useQuery({
    queryKey: ['admin', 'batches'],
    enabled: sessionReady,
    queryFn: () => apiFetch<{ id: string; code: string; name: string }[]>('/api/admin/batches'),
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{
    grantId: string;
    label: string;
    name: string;
  } | null>(null);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createEmail.trim() || !createName.trim()) { setCreateError('Email and full name are required.'); return; }
    setCreateSaving(true); setCreateError(null);
    try {
      const res = await apiFetch<{ user: { id: string; email: string }; tempPassword: string }>(
        '/api/admin/admins',
        { method: 'POST', body: { email: createEmail.trim(), fullName: createName.trim() } }
      );
      setCreatedCreds({ email: res.user.email, tempPassword: res.tempPassword });
      setCreateEmail(''); setCreateName('');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'permissions'] });
      setCreateOpen(false);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create admin.');
    } finally { setCreateSaving(false); }
  };

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantUserId) { setGrantError('Select an admin user.'); return; }
    setGrantSaving(true); setGrantError(null);
    try {
      await apiFetch('/api/admin/permissions', {
        method: 'POST',
        body: { userId: grantUserId, permission: grantPermission, batchId: grantBatchId || null },
      });
      setNotice(`Granted "${PERMISSION_META[grantPermission]?.label}" to the selected admin.`);
      setGrantOpen(false);
      setGrantUserId(''); setGrantBatchId('');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'permissions'] });
    } catch (err: unknown) {
      setGrantError(err instanceof Error ? err.message : 'Failed to grant permission.');
    } finally { setGrantSaving(false); }
  };

  const handleRevoke = async (grantId: string, label: string, name: string) => {
    try {
      await apiFetch(`/api/admin/permissions/${grantId}`, { method: 'DELETE' });
      setNotice(`Revoked "${label}" successfully.`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'permissions'] });
    } catch (err: unknown) {
      setNotice(`Failed to revoke: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  if (grantsQuery.isLoading) return <QuerySkeleton text="Loading permissions…" />;
  if (grantsQuery.error) return <QueryError error={grantsQuery.error} onRetry={() => void grantsQuery.refetch()} />;

  const activeGrants = (grantsQuery.data ?? []).filter(g => !g.revokedAt);
  const revokedGrants = (grantsQuery.data ?? []).filter(g => g.revokedAt);

  // Group active grants by user
  const byUser = new Map<string, { user: AdminUser; grants: PermissionRow[] }>();
  for (const g of activeGrants) {
    if (!byUser.has(g.userId)) byUser.set(g.userId, { user: { id: g.userId, fullName: g.fullName, email: g.email }, grants: [] });
    byUser.get(g.userId)!.grants.push(g);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Authorization · Admin Access Control</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Admin Permissions</h1>
          <p className="text-sm text-[#525D56]">
            Grant specific permissions to admin accounts. Each admin only has access to what they are explicitly granted.
            Permissions can be scoped to a specific batch.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" onClick={() => { setCreateEmail(''); setCreateName(''); setCreateError(null); setCreateOpen(true); }}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Admin Account</span>
          </Button>
          <Button onClick={() => { setGrantUserId(''); setGrantPermission('conduct_recitals'); setGrantBatchId(''); setGrantError(null); setGrantOpen(true); }}>
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>Grant Permission</span>
          </Button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {createdCreds && (
        <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-xl p-4 space-y-2">
          <p className="text-sm font-semibold text-[#92400E]">New admin account created</p>
          <p className="text-xs text-[#92400E]">Email: <strong>{createdCreds.email}</strong></p>
          <p className="text-xs text-[#92400E]">
            Temporary password: <code className="bg-[#FFEDD5] px-1.5 py-0.5 rounded font-mono">{createdCreds.tempPassword}</code>
          </p>
          <p className="text-xs text-[#B45309]">Share this securely. It will not be shown again. The admin must change their password on first login.</p>
          <Button size="sm" variant="outline" onClick={() => setCreatedCreds(null)}>Dismiss</Button>
        </div>
      )}

      {/* Permission reference */}
      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4">
        <p className="text-xs font-semibold text-[#173D35] mb-3 flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
          Available Permissions
        </p>
        <div className="flex flex-wrap gap-2">
          {PERMISSIONS.map(p => (
            <div key={p} className="flex flex-col gap-0.5">
              <PermBadge permission={p} />
            </div>
          ))}
        </div>
      </div>

      {/* Admin permission cards */}
      {byUser.size === 0 ? (
        <EmptyState
          title="No active permission grants"
          description="Grant a permission to an admin account to get started. Admin accounts with no grants have full access by default until their first grant is added."
          action={<Button size="sm" onClick={() => setGrantOpen(true)}><Plus className="w-4 h-4" /><span>Grant First Permission</span></Button>}
        />
      ) : (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-[#202923] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#737B75]" aria-hidden="true" />
            Active Admin Accounts ({byUser.size})
          </h2>
          {Array.from(byUser.values()).map(({ user, grants }) => (
            <div key={user.id} className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#202923]">{user.fullName}</p>
                  <p className="text-xs text-[#737B75]">{user.email}</p>
                </div>
                <Button
                  size="sm" variant="outline"
                  onClick={() => { setGrantUserId(user.id); setGrantBatchId(''); setGrantPermission('conduct_recitals'); setGrantError(null); setGrantOpen(true); }}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Permission</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {grants.map(g => (
                  <div key={g.id} className="flex items-center gap-1.5 group">
                    <PermBadge permission={g.permission} />
                    {g.batchId && (
                      <span className="text-xs text-[#737B75]">
                        · {batchesQuery.data?.find(b => b.id === g.batchId)?.code ?? g.batchId}
                      </span>
                    )}
                    <button
                      type="button"
                      title="Revoke this permission"
                      onClick={() => setRevokeTarget({
                        grantId: g.id,
                        label: PERMISSION_META[g.permission]?.label ?? g.permission,
                        name: user.fullName,
                      })}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-[#B42318] hover:bg-[#FDF3F2] transition-opacity"
                    >
                      <ShieldOff className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#737B75]">
                {grants.length} active permission{grants.length !== 1 ? 's' : ''} · Hover a badge to revoke
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Revoked grants (collapsed) */}
      {revokedGrants.length > 0 && (
        <details className="text-xs text-[#737B75]">
          <summary className="cursor-pointer hover:text-[#202923] select-none">
            {revokedGrants.length} revoked grant{revokedGrants.length !== 1 ? 's' : ''} (history)
          </summary>
          <div className="mt-2 space-y-1 pl-2 border-l border-[#E7E9E3]">
            {revokedGrants.map(g => (
              <p key={g.id} className="line-through text-[#D4D8CE]">
                {g.fullName} · {PERMISSION_META[g.permission]?.label ?? g.permission}
                {g.batchId ? ` (${g.batchId})` : ''}
              </p>
            ))}
          </div>
        </details>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => {
          if (revokeTarget) {
            void handleRevoke(revokeTarget.grantId, revokeTarget.label, revokeTarget.name);
          }
        }}
        title="Revoke permission?"
        message={
          revokeTarget
            ? `Revoke "${revokeTarget.label}" from ${revokeTarget.name}?`
            : ''
        }
        confirmLabel="Revoke Permission"
        variant="danger"
      />

      {/* Create admin modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Admin Account" description="Create a new admin account. You can assign permissions after creation.">
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          {createError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{createError}</span>
            </div>
          )}
          <FieldWrapper label="Full Name" htmlFor="create-name" required>
            <Input id="create-name" value={createName} onChange={e => setCreateName(e.target.value)} placeholder="e.g., Ustadh Ahmad Al-Farsi" />
          </FieldWrapper>
          <FieldWrapper label="Email Address" htmlFor="create-email" required>
            <Input id="create-email" type="email" value={createEmail} onChange={e => setCreateEmail(e.target.value)} placeholder="ahmad@sabeelunnajaah.org" />
          </FieldWrapper>
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-xs text-[#525D56]">
            A temporary password will be generated. The account will have <strong className="text-[#173D35]">no permissions</strong> by default — assign permissions after creation.
          </div>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)} disabled={createSaving}>Cancel</Button>
            <Button type="submit" size="sm" disabled={createSaving}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{createSaving ? 'Creating…' : 'Create Admin Account'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* Grant permission modal */}
      <Modal open={grantOpen} onClose={() => setGrantOpen(false)} title="Grant Permission" description="Assign a permission to an admin account, optionally scoped to a specific batch.">
        <form onSubmit={handleGrant} className="space-y-4">
          {grantError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{grantError}</span>
            </div>
          )}

          <FieldWrapper label="Admin Account" htmlFor="grant-user" required>
            <Select id="grant-user" value={grantUserId} onChange={e => setGrantUserId(e.target.value)}>
              <option value="">Select admin…</option>
              {(adminsQuery.data ?? adminsFromGrants).map(a => (
                <option key={a.id} value={a.id}>{a.fullName} ({a.email})</option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Permission" htmlFor="grant-perm" required>
            <Select id="grant-perm" value={grantPermission} onChange={e => setGrantPermission(e.target.value)}>
              {PERMISSIONS.map(p => (
                <option key={p} value={p}>{PERMISSION_META[p]?.label} — {PERMISSION_META[p]?.description}</option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper
            label="Batch Scope (optional)"
            htmlFor="grant-batch"
            hint="Leave blank for a global grant covering all batches"
          >
            <Select id="grant-batch" value={grantBatchId} onChange={e => setGrantBatchId(e.target.value)}>
              <option value="">All batches (global)</option>
              {(batchesQuery.data ?? []).map(b => (
                <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
              ))}
            </Select>
          </FieldWrapper>

          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3 text-xs text-[#525D56]">
            <strong className="text-[#173D35]">{PERMISSION_META[grantPermission]?.label}:</strong>{' '}
            {PERMISSION_META[grantPermission]?.description}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setGrantOpen(false)} disabled={grantSaving}>Cancel</Button>
            <Button type="submit" size="sm" disabled={grantSaving}>
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{grantSaving ? 'Granting…' : 'Grant Permission'}</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ── Mock-mode page ─────────────────────────────────────────────────────────────
function MockPermissionsPage() {
  const { batches } = useSabeel();
  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Authorization · Admin Access Control</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Admin Permissions</h1>
          <p className="text-sm text-[#525D56]">Grant specific permissions to admin accounts.</p>
        </div>
      </div>
      <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-5 py-4 text-xs text-[#525D56]">
        <strong className="text-[#173D35]">Demo mode:</strong> Permission management requires a live database. Switch to production mode to manage admin permissions.
      </div>
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-3">
        <p className="text-sm font-semibold text-[#202923]">Available permissions ({PERMISSIONS.length})</p>
        <div className="flex flex-wrap gap-2">
          {PERMISSIONS.map(p => <PermBadge key={p} permission={p} />)}
        </div>
      </div>
      <div className="text-xs text-[#737B75] px-1">
        {batches.length} batches available for batch-scoped permission grants in live mode.
      </div>
    </div>
  );
}

export default function AdminPermissionsPage() {
  if (!isMock) return <RealPermissionsPage />;
  return <MockPermissionsPage />;
}
