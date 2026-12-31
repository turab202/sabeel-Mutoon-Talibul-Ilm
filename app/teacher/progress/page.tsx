'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowUpDown, Eye, RefreshCcw, Search } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { InlineLoading, Skeleton } from '@/components/ui/LoadingStates';
import { useTeacherProgress } from '@/hooks/teacher/useTeacherProgress';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import type { ApiTeacherProgressDetail, ApiProgressStudentRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

interface ProgressRow {
  id: string;
  fullName: string;
  email: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  timeZone: string;
  status: string;
  completedAssignments: number;
  totalAssigned: number;
  progressPercentage: number;
  dailyThathbeetStreak: number;
  submittedCount: number;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

// ── Real-mode inner component (uses hooks) ───────────────────────────────────
function RealProgressPage() {
  const batchesQuery = useTeacherBatches();

  const [selectedBatchId, setSelectedBatchId] = useState('all');
  const [performance, setPerformance] = useState('all');
  const [sort, setSort] = useState('name_asc');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiTeacherProgressDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const progressQuery = useTeacherProgress({
    batchId: selectedBatchId === 'all' ? undefined : selectedBatchId,
    search: debouncedSearch || undefined,
    performance: performance === 'all' ? undefined : performance,
    sort,
    page,
    pageSize,
  });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!selectedStudentId) { setDetail(null); return; }
    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);
    apiFetch<ApiTeacherProgressDetail>(`/api/teacher/progress/${selectedStudentId}`)
      .then((data) => { if (!cancelled) setDetail(data); })
      .catch((err: unknown) => { if (!cancelled) setDetailError(err instanceof Error ? err.message : 'Unable to load student details.'); })
      .finally(() => { if (!cancelled) setDetailLoading(false); });
    return () => { cancelled = true; };
  }, [selectedStudentId]);

  if (progressQuery.isLoading || batchesQuery.isLoading) {
    return <QuerySkeleton text="Loading student progress…" />;
  }
  if (progressQuery.error) {
    return (
      <QueryError
        error={progressQuery.error}
        onRetry={() => { void progressQuery.refetch(); }}
      />
    );
  }

  const data = progressQuery.data;
  const rows: ProgressRow[] = (data?.students ?? []).map((s: ApiProgressStudentRow) => ({
    id: s.id,
    fullName: s.fullName,
    email: s.email,
    batchId: s.batchId,
    batchCode: s.batchCode,
    batchName: s.batchName,
    timeZone: s.timeZone,
    status: s.status,
    completedAssignments: s.completedAssignments,
    totalAssigned: s.totalAssigned,
    progressPercentage: s.progressPercentage,
    dailyThathbeetStreak: s.dailyThathbeetStreak,
    submittedCount: s.submittedCount,
  }));
  const summary = data?.summary ?? { totalStudents: 0, averageProgress: 0, needsAttention: 0, activeStreaks: 0 };
  const pagination = data?.pagination ?? { page: 1, pageSize, total: 0, totalPages: 0 };
  const batchOptions = data?.batches ?? batchesQuery.data?.map((b) => ({ id: b.id, code: b.code, name: b.name })) ?? [];
  const totalPages = pagination.totalPages;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Memorization Analytics</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Student Progress</h1>
          <p className="max-w-2xl text-sm text-[#525D56]">
            Review memorization completion and Thathbeet activity across your assigned cohorts.
          </p>
        </div>
        <div className="min-w-0 sm:w-64">
          <Select aria-label="Assigned batch" value={selectedBatchId} onChange={(event) => { setSelectedBatchId(event.target.value); setPage(1); }}>
            <option value="all">All Assigned Batches</option>
            {batchOptions.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.code} · {batch.name}</option>
            ))}
          </Select>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Progress summary">
        {[
          { label: 'Assigned Students', value: summary.totalStudents },
          { label: 'Average Progress', value: `${summary.averageProgress}%` },
          { label: 'Needs Attention', value: summary.needsAttention },
          { label: 'Active Streaks', value: summary.activeStreaks },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
            <p className="text-xs text-[#737B75]">{item.label}</p>
            <p className="mt-1 font-mono-tabular text-xl font-semibold text-[#173D35]">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5" aria-label="Student directory">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-end xl:justify-between">
          <div className="w-full xl:max-w-md">
            <label htmlFor="progress-search" className="mb-1.5 block text-xs font-semibold text-[#525D56]">Search students</label>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <div className="relative min-w-0 w-full min-[360px]:w-auto min-[360px]:flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737B75]" aria-hidden="true" />
                <Input id="progress-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Student name" className="h-10 pl-8 text-xs sm:h-11" />
              </div>
              <Select
                id="progress-filter"
                aria-label="Performance filter"
                value={performance}
                onChange={(event) => { setPerformance(event.target.value); setPage(1); }}
                className="h-9 w-[64px] shrink-0 px-1 text-[10px] sm:h-10 sm:w-[130px] sm:px-3.5 sm:text-sm"
              >
                <option value="all">All</option>
                <option value="needs_attention">Attention</option>
                <option value="excellent">High</option>
                <option value="inactive">Inactive</option>
              </Select>
              <div className="relative h-9 w-8 shrink-0">
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35]">
                  <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                </span>
                <select
                  id="progress-sort"
                  aria-label="Sort students"
                  title="Sort students"
                  value={sort}
                  onChange={(event) => { setSort(event.target.value); setPage(1); }}
                  className="absolute inset-0 h-9 w-8 cursor-pointer opacity-0"
                >
                  <option value="name_asc">Student name A–Z</option>
                  <option value="name_desc">Student name Z–A</option>
                  <option value="progress_desc">Highest progress</option>
                  <option value="progress_asc">Lowest progress</option>
                  <option value="streak_desc">Longest daily streak</option>
                  <option value="streak_asc">Shortest daily streak</option>
                  <option value="submitted_desc">Most submitted Thathbeet</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D4D8CE] px-4 py-10 text-center">
            <p className="text-sm font-semibold text-[#202923]">No students found</p>
            <p className="mt-1 text-xs text-[#737B75]">Try another search, batch, or performance filter.</p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-xl border border-[#E7E9E3] lg:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E7E9E3] bg-[#FAF8F2] text-xs font-medium text-[#737B75]">
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Memorization Progress</th>
                      <th className="px-4 py-3">Daily Streak</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E9E3]">
                    {rows.map((row) => (
                      <tr key={row.id} className="text-sm transition-colors hover:bg-[#FAF8F2]/70">
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setSelectedStudentId(row.id)} className="flex items-center gap-3 text-left">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFECE0] text-xs font-semibold text-[#173D35]">{getInitials(row.fullName)}</span>
                            <span className="min-w-0">
                              <span className="block font-semibold text-[#202923]">{row.fullName}</span>
                              <span className="mt-0.5 block text-xs text-[#737B75]">{row.batchCode} · {row.batchName}</span>
                            </span>
                          </button>
                        </td>
                        <td className="w-52 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFECE0]"><div className="h-full rounded-full bg-[#173D35]" style={{ width: `${Math.min(100, row.progressPercentage)}%` }} /></div>
                            <span className="w-10 text-right font-mono-tabular text-xs font-semibold text-[#202923]">{row.progressPercentage}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-xs text-[#202923]">{row.dailyThathbeetStreak} days</td>
                        <td className="px-4 py-3 font-mono-tabular text-xs text-[#202923]">{row.submittedCount}</td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="outline" size="sm" onClick={() => setSelectedStudentId(row.id)}><Eye className="h-3.5 w-3.5" />View Details</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 lg:hidden">
              {rows.map((row) => (
                <article key={row.id} className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
                  <button type="button" onClick={() => setSelectedStudentId(row.id)} className="flex w-full items-center gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFECE0] text-xs font-semibold text-[#173D35]">{getInitials(row.fullName)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-[#202923]">{row.fullName}</span>
                      <span className="mt-0.5 block text-xs text-[#737B75]">{row.batchCode} · {row.batchName}</span>
                    </span>
                    <span className="font-mono-tabular text-sm font-semibold text-[#173D35]">{row.progressPercentage}%</span>
                  </button>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EFECE0]"><div className="h-full rounded-full bg-[#173D35]" style={{ width: `${Math.min(100, row.progressPercentage)}%` }} /></div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div><p className="text-[#737B75]">Streak</p><p className="mt-0.5 font-mono-tabular font-semibold text-[#202923]">{row.dailyThathbeetStreak}d</p></div>
                    <div><p className="text-[#737B75]">Submitted</p><p className="mt-0.5 font-mono-tabular font-semibold text-[#202923]">{row.submittedCount}</p></div>
                  </div>
                  <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setSelectedStudentId(row.id)}><Eye className="h-3.5 w-3.5" />View Details</Button>
                </article>
              ))}
            </div>
          </>
        )}

        {pagination.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#E7E9E3] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#737B75]">
              Showing {((pagination.page - 1) * pagination.pageSize) + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total} students
            </p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
              <span className="px-2 text-xs font-medium text-[#525D56]">Page {pagination.page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={pagination.page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selectedStudentId)}
        onClose={() => { setSelectedStudentId(null); setDetail(null); }}
        title={detail?.student.fullName ?? 'Student Details'}
        description={detail ? `${detail.student.batchCode} · ${detail.student.batchName}` : undefined}
        size="lg"
        footer={<Button size="sm" onClick={() => { setSelectedStudentId(null); setDetail(null); }}>Close</Button>}
      >
        {detailLoading ? (
          <div className="space-y-3">
            <InlineLoading message="Loading student details…" />
            {[1, 2, 3].map((item) => <Skeleton key={item} className="h-20 rounded-lg" />)}
          </div>
        ) : detailError ? (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-[#F0C7C3] bg-[#FDF3F2] p-4 text-sm text-[#B42318]">
            <div className="flex items-start gap-2"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{detailError}</span></div>
            <Button variant="outline" size="sm" onClick={() => { const id = selectedStudentId; setSelectedStudentId(null); window.setTimeout(() => setSelectedStudentId(id), 50); }}><RefreshCcw className="h-3.5 w-3.5" />Try again</Button>
          </div>
        ) : detail ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Progress</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#173D35]">{detail.student.progressPercentage}%</p></div>
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Daily Streak</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#202923]">{detail.student.dailyThathbeetStreak}d</p></div>
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Submitted</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#202923]">{detail.metrics.submitted}</p></div>
            </div>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#202923]">Submission History</h3>
              {detail.submissions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#D4D8CE] p-4 text-xs text-[#737B75]">No submission records are available.</p>
              ) : (
                <div className="divide-y divide-[#E7E9E3] rounded-lg border border-[#E7E9E3]">
                  {detail.submissions.slice(0, 12).map((submission) => (
                    <div key={submission.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                      <div className="min-w-0"><p className="text-sm font-medium text-[#202923]">{submission.portionLabel}</p><p className="mt-0.5 text-xs text-[#737B75]">{submission.mutoonTitle}</p></div>
                      <StatusBadge status={submission.status === 'submitted' ? 'submitted' : 'not_submitted'} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#202923]">Weekly Results</h3>
              {detail.weeklyHistory.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#D4D8CE] p-4 text-xs text-[#737B75]">No published weekly records are available.</p>
              ) : (
                <div className="divide-y divide-[#E7E9E3] rounded-lg border border-[#E7E9E3]">
                  {detail.weeklyHistory.map((record) => (
                    <div key={record.id} className="grid grid-cols-2 gap-3 px-3.5 py-3 text-xs sm:grid-cols-3">
                      <div><p className="text-[#737B75]">Week</p><p className="mt-0.5 font-medium text-[#202923]">{record.weekLabel}</p></div>
                      <div><p className="text-[#737B75]">Weekly Total</p><p className="mt-0.5 font-mono-tabular font-medium text-[#202923]">{record.weeklyTotal} / {record.weeklyMax}</p></div>
                      <div><p className="text-[#737B75]">Recital</p><p className="mt-0.5 font-medium text-[#202923]">{record.recitalAttended ? 'Attended' : 'Not attended'}</p></div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#202923]">Recital Participation</h3>
              {detail.recitalHistory.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#D4D8CE] p-4 text-xs text-[#737B75]">No recital attendance records are available.</p>
              ) : (
                <div className="divide-y divide-[#E7E9E3] rounded-lg border border-[#E7E9E3]">
                  {detail.recitalHistory.map((record) => (
                    <div key={record.sessionId} className="flex items-start justify-between gap-3 px-3.5 py-3">
                      <div><p className="text-sm font-medium text-[#202923]">{record.revisionMaterial}</p><p className="mt-0.5 text-xs text-[#737B75]">{record.date}{record.marksAwarded ? ` · ${record.marksAwarded} marks` : ''}</p></div>
                      <StatusBadge
                        status={
                          record.participationStatus === 'attended'
                            ? 'attended'
                            : record.participationStatus === 'absent'
                              ? 'absent'
                              : record.participationStatus === 'excused'
                                ? 'excused'
                                : 'scheduled'
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

// ── Mock-mode progress page ───────────────────────────────────────────────────
function MockProgressPage() {
  const { activeTeacher, batches, students, submissions } = useSabeel();
  const assignedBatches = useMemo(
    () => batches.filter((batch) => activeTeacher.assignedBatchIds.includes(batch.id)),
    [activeTeacher.assignedBatchIds, batches],
  );

  const [selectedBatchId, setSelectedBatchId] = useState('all');
  const [performance, setPerformance] = useState('all');
  const [sort, setSort] = useState('name_asc');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const { rows, batchOptions, summary, pagination } = useMemo(() => {
    const visible = students
      .filter((student) => activeTeacher.assignedBatchIds.includes(student.batchId))
      .filter((student) => selectedBatchId === 'all' || student.batchId === selectedBatchId)
      .filter((student) => student.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()))
      .map((student) => {
        const batch = batches.find((item) => item.id === student.batchId);
        const progress = student.totalAssigned > 0
          ? Math.round((student.completedAssignments / student.totalAssigned) * 100)
          : 0;
        const studentSubmissions = submissions.filter((submission) => submission.studentId === student.id);
        return {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          batchId: student.batchId,
          batchCode: batch?.code ?? '',
          batchName: batch?.name ?? '',
          timeZone: student.timeZone,
          status: student.status,
          completedAssignments: student.completedAssignments,
          totalAssigned: student.totalAssigned,
          progressPercentage: progress,
          dailyThathbeetStreak: student.dailyThathbeetStreak,
          submittedCount: studentSubmissions.filter((s) => s.status === 'submitted').length,
        };
      });

    const filtered = visible.filter((row) => {
      if (performance === 'needs_attention') return row.progressPercentage < 50 || row.dailyThathbeetStreak <= 0;
      if (performance === 'excellent') return row.progressPercentage >= 80;
      if (performance === 'inactive') return row.dailyThathbeetStreak <= 0;
      return true;
    });

    filtered.sort((a, b) => {
      if (sort === 'name_desc') return b.fullName.localeCompare(a.fullName);
      if (sort === 'progress_desc') return b.progressPercentage - a.progressPercentage;
      if (sort === 'progress_asc') return a.progressPercentage - b.progressPercentage;
      if (sort === 'streak_desc') return b.dailyThathbeetStreak - a.dailyThathbeetStreak;
      if (sort === 'streak_asc') return a.dailyThathbeetStreak - b.dailyThathbeetStreak;
      if (sort === 'submitted_desc') return b.submittedCount - a.submittedCount;
      return a.fullName.localeCompare(b.fullName);
    });

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
    const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
    const average = total
      ? Math.round(filtered.reduce((sum, row) => sum + row.progressPercentage, 0) / total)
      : 0;

    return {
      rows: pageRows,
      batchOptions: assignedBatches.map((batch) => ({ id: batch.id, code: batch.code, name: batch.name })),
      summary: {
        totalStudents: total,
        averageProgress: average,
        needsAttention: filtered.filter((row) => row.progressPercentage < 50 || row.dailyThathbeetStreak <= 0).length,
        activeStreaks: filtered.filter((row) => row.dailyThathbeetStreak > 0).length,
      },
      pagination: { page: safePage, pageSize, total, totalPages },
    };
  }, [students, activeTeacher.assignedBatchIds, selectedBatchId, debouncedSearch, batches, submissions, performance, sort, page, pageSize, assignedBatches]);

  const mockDetail = useMemo(() => {
    if (!selectedStudentId) return null;
    const student = students.find((item) => item.id === selectedStudentId);
    if (!student) return null;
    const batch = batches.find((item) => item.id === student.batchId);
    const studentSubmissions = submissions.filter((submission) => submission.studentId === student.id);
    const progress = student.totalAssigned > 0
      ? Math.round((student.completedAssignments / student.totalAssigned) * 100)
      : 0;
    return {
      student: {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        batchId: student.batchId,
        batchCode: batch?.code ?? '',
        batchName: batch?.name ?? '',
        timeZone: student.timeZone,
        status: student.status,
        completedAssignments: student.completedAssignments,
        totalAssigned: student.totalAssigned,
        progressPercentage: progress,
        dailyThathbeetStreak: student.dailyThathbeetStreak,
        submittedCount: studentSubmissions.length,
        enrolledAt: student.enrolledAt,
      },
      metrics: {
        submitted: studentSubmissions.filter((s) => s.status === 'submitted').length,
        totalSubmissions: studentSubmissions.length,
      },
      submissions: studentSubmissions.map((s) => ({
        id: s.id,
        category: s.category,
        mutoonTitle: s.mutoonTitle,
        portionLabel: s.portionLabel,
        status: s.status,
        submittedAt: s.submittedAt,
        submissionDate: s.submissionDate ?? null,
        attemptNumber: s.attemptNumber,
      })),
      weeklyHistory: [] as Array<{id: string; weekNumber: number; weekLabel: string; status: string; dailyThathbeetScore: string; dailyThathbeetMax: string; newMemorizationScore: string; newMemorizationMax: string; liveRecitalScore: string; liveRecitalMax: string; weeklyThathbeetScore: string | null; weeklyThathbeetMax: string | null; weeklyTotal: string; weeklyMax: string; recitalAttended: boolean; teacherFeedback: string; publishedAt: string | null}>,
      recitalHistory: [] as Array<{sessionId: string; date: string; revisionMaterial: string; participationStatus: string; marksAwarded: string | null; teacherNotes: string | null}>,
    };
  }, [selectedStudentId, students, batches, submissions]);

  const totalPages = pagination.totalPages;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Memorization Analytics</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Student Progress</h1>
          <p className="max-w-2xl text-sm text-[#525D56]">
            Review memorization completion and Thathbeet activity across your assigned cohorts.
          </p>
        </div>
        <div className="min-w-0 sm:w-64">
          <Select aria-label="Assigned batch" value={selectedBatchId} onChange={(event) => { setSelectedBatchId(event.target.value); setPage(1); }}>
            <option value="all">All Assigned Batches</option>
            {batchOptions.map((batch) => (
              <option key={batch.id} value={batch.id}>{batch.code} · {batch.name}</option>
            ))}
          </Select>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Progress summary">
        {[
          { label: 'Assigned Students', value: summary.totalStudents },
          { label: 'Average Progress', value: `${summary.averageProgress}%` },
          { label: 'Needs Attention', value: summary.needsAttention },
          { label: 'Active Streaks', value: summary.activeStreaks },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
            <p className="text-xs text-[#737B75]">{item.label}</p>
            <p className="mt-1 font-mono-tabular text-xl font-semibold text-[#173D35]">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4 sm:p-5" aria-label="Student directory">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-end xl:justify-between">
          <div className="w-full xl:max-w-md">
            <label htmlFor="mock-progress-search" className="mb-1.5 block text-xs font-semibold text-[#525D56]">Search students</label>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <div className="relative min-w-0 w-full min-[360px]:w-auto min-[360px]:flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#737B75]" aria-hidden="true" />
                <Input id="mock-progress-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Student name" className="h-10 pl-8 text-xs sm:h-11" />
              </div>
              <Select
                aria-label="Performance filter"
                value={performance}
                onChange={(event) => { setPerformance(event.target.value); setPage(1); }}
                className="h-9 w-[64px] shrink-0 px-1 text-[10px] sm:h-10 sm:w-[130px] sm:px-3.5 sm:text-sm"
              >
                <option value="all">All</option>
                <option value="needs_attention">Attention</option>
                <option value="excellent">High</option>
                <option value="inactive">Inactive</option>
              </Select>
              <div className="relative h-9 w-8 shrink-0">
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35]">
                  <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                </span>
                <select
                  aria-label="Sort students"
                  title="Sort students"
                  value={sort}
                  onChange={(event) => { setSort(event.target.value); setPage(1); }}
                  className="absolute inset-0 h-9 w-8 cursor-pointer opacity-0"
                >
                  <option value="name_asc">Student name A–Z</option>
                  <option value="name_desc">Student name Z–A</option>
                  <option value="progress_desc">Highest progress</option>
                  <option value="progress_asc">Lowest progress</option>
                  <option value="streak_desc">Longest daily streak</option>
                  <option value="streak_asc">Shortest daily streak</option>
                  <option value="submitted_desc">Most submitted Thathbeet</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D4D8CE] px-4 py-10 text-center">
            <p className="text-sm font-semibold text-[#202923]">No students found</p>
            <p className="mt-1 text-xs text-[#737B75]">Try another search, batch, or performance filter.</p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-xl border border-[#E7E9E3] lg:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E7E9E3] bg-[#FAF8F2] text-xs font-medium text-[#737B75]">
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Memorization Progress</th>
                      <th className="px-4 py-3">Daily Streak</th>
                      <th className="px-4 py-3">Submitted</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E9E3]">
                    {rows.map((row) => (
                      <tr key={row.id} className="text-sm transition-colors hover:bg-[#FAF8F2]/70">
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setSelectedStudentId(row.id)} className="flex items-center gap-3 text-left">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFECE0] text-xs font-semibold text-[#173D35]">{getInitials(row.fullName)}</span>
                            <span className="min-w-0">
                              <span className="block font-semibold text-[#202923]">{row.fullName}</span>
                              <span className="mt-0.5 block text-xs text-[#737B75]">{row.batchCode} · {row.batchName}</span>
                            </span>
                          </button>
                        </td>
                        <td className="w-52 px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFECE0]"><div className="h-full rounded-full bg-[#173D35]" style={{ width: `${Math.min(100, row.progressPercentage)}%` }} /></div>
                            <span className="w-10 text-right font-mono-tabular text-xs font-semibold text-[#202923]">{row.progressPercentage}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-xs text-[#202923]">{row.dailyThathbeetStreak} days</td>
                        <td className="px-4 py-3 font-mono-tabular text-xs text-[#202923]">{row.submittedCount}</td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="outline" size="sm" onClick={() => setSelectedStudentId(row.id)}><Eye className="h-3.5 w-3.5" />View Details</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3 lg:hidden">
              {rows.map((row) => (
                <article key={row.id} className="rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
                  <button type="button" onClick={() => setSelectedStudentId(row.id)} className="flex w-full items-center gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFECE0] text-xs font-semibold text-[#173D35]">{getInitials(row.fullName)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-[#202923]">{row.fullName}</span>
                      <span className="mt-0.5 block text-xs text-[#737B75]">{row.batchCode} · {row.batchName}</span>
                    </span>
                    <span className="font-mono-tabular text-sm font-semibold text-[#173D35]">{row.progressPercentage}%</span>
                  </button>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EFECE0]"><div className="h-full rounded-full bg-[#173D35]" style={{ width: `${Math.min(100, row.progressPercentage)}%` }} /></div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div><p className="text-[#737B75]">Streak</p><p className="mt-0.5 font-mono-tabular font-semibold text-[#202923]">{row.dailyThathbeetStreak}d</p></div>
                    <div><p className="text-[#737B75]">Submitted</p><p className="mt-0.5 font-mono-tabular font-semibold text-[#202923]">{row.submittedCount}</p></div>
                  </div>
                  <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setSelectedStudentId(row.id)}><Eye className="h-3.5 w-3.5" />View Details</Button>
                </article>
              ))}
            </div>
          </>
        )}

        {pagination.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#E7E9E3] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#737B75]">
              Showing {((pagination.page - 1) * pagination.pageSize) + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total} students
            </p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
              <span className="px-2 text-xs font-medium text-[#525D56]">Page {pagination.page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={pagination.page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>Next</Button>
            </div>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selectedStudentId)}
        onClose={() => { setSelectedStudentId(null); }}
        title={mockDetail?.student.fullName ?? 'Student Details'}
        description={mockDetail ? `${mockDetail.student.batchCode} · ${mockDetail.student.batchName}` : undefined}
        size="lg"
        footer={<Button size="sm" onClick={() => setSelectedStudentId(null)}>Close</Button>}
      >
        {mockDetail ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Progress</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#173D35]">{mockDetail.student.progressPercentage}%</p></div>
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Daily Streak</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#202923]">{mockDetail.student.dailyThathbeetStreak}d</p></div>
              <div className="rounded-lg border border-[#E7E9E3] bg-[#FAF8F2] p-3"><p className="text-xs text-[#737B75]">Submitted</p><p className="mt-1 font-mono-tabular text-lg font-semibold text-[#202923]">{mockDetail.metrics.submitted}</p></div>
            </div>
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#202923]">Submission History</h3>
              {mockDetail.submissions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#D4D8CE] p-4 text-xs text-[#737B75]">No submission records are available.</p>
              ) : (
                <div className="divide-y divide-[#E7E9E3] rounded-lg border border-[#E7E9E3]">
                  {mockDetail.submissions.slice(0, 12).map((submission) => (
                    <div key={submission.id} className="flex items-start justify-between gap-3 px-3.5 py-3">
                      <div className="min-w-0"><p className="text-sm font-medium text-[#202923]">{submission.portionLabel}</p><p className="mt-0.5 text-xs text-[#737B75]">{submission.mutoonTitle}</p></div>
                      <StatusBadge status={submission.status === 'submitted' ? 'submitted' : 'not_submitted'} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default function TeacherProgressPage() {
  if (!isMock) return <RealProgressPage />;
  return <MockProgressPage />;
}
