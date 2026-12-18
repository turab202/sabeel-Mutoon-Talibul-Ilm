'use client';

import React, { useState } from 'react';
import { ResultsManagementWorkspace } from '@/features/results/ResultsManagementWorkspace';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminResults } from '@/hooks/admin/useAdminResults';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Card } from '@/components/ui/Card';
import { num, type ApiAdminResultRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode results view ────────────────────────────────────────────────────
function RealAdminResultsPage() {
  const batchesQ = useAdminBatches();
  const batches = batchesQ.data ?? [];

  const [batchFilter, setBatchFilter] = useState<string>('all');

  const resultsQ = useAdminResults(batchFilter !== 'all' ? { batchId: batchFilter } : undefined);
  const rows: ApiAdminResultRow[] = resultsQ.data ?? [];

  const columns: DataColumn<ApiAdminResultRow>[] = [
    {
      key: 'student',
      header: 'Student & Mutoon',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.studentName}</p>
          <p className="text-xs text-[#737B75]">{row.studentEmail}</p>
          <p className="text-xs text-[#737B75] mt-0.5">{row.mutoonTitle} · {row.resultType}</p>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Batch',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.batchCode}</p>
          <p className="text-xs text-[#737B75]">{row.batchName}</p>
        </div>
      ),
    },
    {
      key: 'coursework',
      header: 'Coursework Marks',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#525D56] space-y-0.5">
          <p>Thathbeet: {num(row.thathbeetMarks) || '—'} · New Mem: {num(row.newMemorizationMarks) || '—'}</p>
          <p>Recital: {num(row.liveRecitalMarks) || '—'}{row.weeklyThathbeetMarks !== null ? ` · Weekly: ${num(row.weeklyThathbeetMarks)}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'exam',
      header: 'Combined Exam',
      render: (row) => (
        <div className="text-xs font-mono-tabular">
          {row.combinedExamScore !== null ? (
            <>
              <p className="font-semibold text-[#173D35]">
                {num(row.combinedExamScore)}/{num(row.maxCombinedExamScore)} ({row.examPercentage}%)
              </p>
              <p className="text-[#737B75]">
                W: {num(row.writtenExamMarks)} · O: {num(row.oralExamMarks)}
              </p>
            </>
          ) : (
            <span className="text-[#737B75]">Pending</span>
          )}
        </div>
      ),
    },
    {
      key: 'exam_status',
      header: 'Exam Status',
      render: (row) => <StatusBadge status={row.examPassStatus} />,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-mono-tabular font-semibold text-[#202923]">
          {num(row.totalMarks)}/{num(row.maxTotalMarks)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Visibility',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  if (batchesQ.isLoading) return <QuerySkeleton text="جارٍ تحميل النتائج…" />;
  if (batchesQ.error)
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Program-Wide Marksheets · Staff Only</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Results &amp; Marksheet Management
          </h1>
          <p className="text-sm text-[#525D56]">
            View published and draft result records across all batches and students.
          </p>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            aria-label="Filter results by batch"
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

      {resultsQ.isLoading ? (
        <QuerySkeleton text="جارٍ تحميل النتائج…" />
      ) : resultsQ.error ? (
        <QueryError error={resultsQ.error} onRetry={() => void resultsQ.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search student or Mutoon..."
          searchableText={(row) => `${row.studentName} ${row.studentEmail} ${row.mutoonTitle} ${row.batchCode}`}
          emptyTitle="No result records found"
          emptyDescription="Result records will appear here once teachers publish them."
        />
      )}
    </div>
  );
}

export default function AdminResultsPage() {
  if (!isMock) return <RealAdminResultsPage />;
  return <ResultsManagementWorkspace scope="admin" />;
}
