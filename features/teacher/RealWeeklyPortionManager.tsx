'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  WeeklyPortionPackModal,
  WeeklyPortionPackListItem,
} from '@/components/shared/WeeklyPortionPackModal';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherWeeklyPortions } from '@/hooks/teacher/useTeacherWeeklyPortions';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherCourses } from '@/hooks/teacher/useTeacherCourses';
import { useTeacherMutoon } from '@/hooks/teacher/useTeacherMutoon';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiWeeklyPortionRow } from '@/types/api';

// ── Real-mode teacher surface — same rich create/edit form as the admin modal ──
export function RealWeeklyPortionManager({ mode }: { mode: 'teacher' | 'admin' }) {
  const queryClient = useQueryClient();
  const portionsQuery = useTeacherWeeklyPortions();
  const batchesQuery = useTeacherBatches();
  const coursesQuery = useTeacherCourses();
  const mutoonQuery = useTeacherMutoon();

  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editPack, setEditPack] = useState<ApiWeeklyPortionRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apiBatches = batchesQuery.data ?? [];
  const apiCourses = coursesQuery.data ?? [];
  const apiMutoon = mutoonQuery.data ?? [];
  const portions = portionsQuery.data ?? [];

  const visiblePortions = useMemo(() => {
    if (batchFilter === 'all') return portions;
    return portions.filter((p) => p.batchId === batchFilter);
  }, [portions, batchFilter]);

  const openCreate = () => {
    setEditPack(null);
    setModalOpen(true);
  };

  const openEdit = (pack: ApiWeeklyPortionRow) => {
    setEditPack(pack);
    setModalOpen(true);
  };

  const handleSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ['teacher'] });
    setNotice(editPack ? 'Weekly package updated.' : 'Weekly package published.');
    setModalOpen(false);
  };

  if (batchesQuery.isLoading || portionsQuery.isLoading) return <QuerySkeleton text="Loading weekly portions…" />;
  if (batchesQuery.error) return <QueryError error={batchesQuery.error} onRetry={() => { void batchesQuery.refetch(); }} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Weekly Planning · Assignments, Materials &amp; Audio</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Portions</h1>
          <p className="text-sm text-[#525D56]">Prepare and publish each week&apos;s learning portions for your batches.</p>
        </div>
        <Button onClick={openCreate}><Plus className="w-4 h-4" aria-hidden="true" /><span>Publish Weekly Portion</span></Button>
      </div>

      {notice && (<div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3"><CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{notice}</span></div>)}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} aria-label="Filter weekly portions by batch" className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]">
          <option value="all">{mode === 'teacher' ? 'All Assigned Batches' : 'All Batches'}</option>
          {apiBatches.map((b) => (<option key={b.id} value={b.id}>{b.code} — {b.name}</option>))}
        </select>
        <span className="text-xs text-[#737B75] font-mono-tabular">{visiblePortions.length} published portion{visiblePortions.length !== 1 ? 's' : ''}</span>
      </div>

      {visiblePortions.length === 0 ? (
        <EmptyState title="No weekly portions published yet" description="Click Publish Weekly Portion to prepare and push this week's assignment, Arabic text, audio, and explanation to your batch." action={<Button size="sm" onClick={openCreate}>Publish Weekly Portion</Button>} />
      ) : (
        <div className="space-y-5">
          {visiblePortions.map((pack: ApiWeeklyPortionRow) => {
            const batch = apiBatches.find((b) => b.id === pack.batchId);
            return (
              <WeeklyPortionPackListItem
                key={pack.id}
                pack={pack}
                batchCode={batch?.code ?? pack.batchId}
                onEdit={openEdit}
              />
            );
          })}
        </div>
      )}

      <WeeklyPortionPackModal
        key={modalOpen ? (editPack?.id ?? 'new') : 'closed'}
        mode={mode === 'teacher' ? 'teacher' : 'admin'}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editPack={editPack}
        batches={apiBatches}
        allCourses={apiCourses}
        allMutoon={apiMutoon}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
