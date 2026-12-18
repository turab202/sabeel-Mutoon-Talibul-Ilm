'use client';

import React, { useState } from 'react';
import { WeeklyResultsManagementWorkspace } from '@/features/results/WeeklyResultsManagementWorkspace';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminWeeklyResults } from '@/hooks/admin/useAdminWeeklyResults';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { num, type ApiWeeklyResultRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode weekly results view ─────────────────────────────────────────────
function RealAdminWeeklyResultsPage() {
  const batchesQ = useAdminBatches();
  const batches = batchesQ.data ?? [];

  const [batchFilter, setBatchFilter] = useState<string>('all');

  const weeklyResultsQ = useAdminWeeklyResults(
    batchFilter !== 'all' ? { batchId: batchFilter } : undefined
  );
  const rows: ApiWeeklyResultRow[] = weeklyResultsQ.data ?? [];

  const columns: DataColumn<ApiWeeklyResultRow>[] = [
    {
      key: 'student',
      header: 'Student & Week',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.studentId}</p>
          <p className="text-xs text-[#737B75]">{row.weekLabel} · {row.mutoonTitle}</p>
        </div>
      ),
    },
    {
      key: 'scores',
      header: 'Category Breakdown',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>Daily: {num(row.dailyThathbeetScore)}/{num(row.dailyThathbeetMax)} · New: {num(row.newMemorizationScore)}/{num(row.newMemorizationMax)}</p>
          <p>Recital: {num(row.liveRecitalScore)}/{num(row.liveRecitalMax)}{row.weeklyThathbeetScore !== null ? ` · Weekly: ${num(row.weeklyThathbeetScore)}/${num(row.weeklyThathbeetMax)}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Weekly Total',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular font-semibold text-[#173D35]">
          {num(row.weeklyTotal)} / {num(row.weeklyMax)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  if (batchesQ.isLoading) return <QuerySkeleton text="جارٍ تحميل نتائج الأسبوع…" />;
  if (batchesQ.error)
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Ongoing Study Tracking · Distinct from Final Examinations</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Weekly Results Management
          </h1>
          <p className="text-sm text-[#525D56]">
            View weekly scores for Daily Thathbeet, New Memorization, conditional Weekly
            Thathbeet, and Live Recital participation across all batches.
          </p>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter weekly results by batch"
            className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs font-medium text-[#202923]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {weeklyResultsQ.isLoading ? (
        <QuerySkeleton text="جارٍ تحميل النتائج…" />
      ) : weeklyResultsQ.error ? (
        <QueryError error={weeklyResultsQ.error} onRetry={() => void weeklyResultsQ.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search student or week..."
          searchableText={(row) => `${row.studentId} ${row.weekLabel} ${row.mutoonTitle}`}
          emptyTitle="No weekly results recorded"
          emptyDescription="Weekly result records will appear here once teachers publish them."
        />
      )}
    </div>
  );
}

export default function AdminWeeklyResultsPage() {
  if (!isMock) return <RealAdminWeeklyResultsPage />;
  return <WeeklyResultsManagementWorkspace scope="admin" />;
}
