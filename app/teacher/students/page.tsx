'use client';

import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StudentProfile } from '@/types/domain';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { InlineLoading, Skeleton } from '@/components/ui/LoadingStates';
import { useTeacherStudents } from '@/hooks/teacher/useTeacherStudents';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { apiFetch } from '@/lib/api-client';
import type { ApiTeacherProgressDetail, ApiTeacherStudentRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

export default function TeacherStudentsPage() {
  const { activeTeacher, batches, students, submissions, recitalGroups } = useSabeel();

  // Real-mode hooks
  const studentsQuery = useTeacherStudents();
  const batchesQuery = useTeacherBatches();

  const [selectedRealStudent, setSelectedRealStudent] = useState<ApiTeacherStudentRow | null>(null);
  const [realDetail, setRealDetail] = useState<ApiTeacherProgressDetail | null>(null);
  const [realDetailLoading, setRealDetailLoading] = useState(false);
  const [realDetailError, setRealDetailError] = useState<string | null>(null);
  // ── Mock-mode state (declared unconditionally to satisfy rules-of-hooks) ────
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);

  const openRealDetail = (student: ApiTeacherStudentRow) => {
    setSelectedRealStudent(student);
    setRealDetail(null);
    setRealDetailError(null);
    setRealDetailLoading(true);
    apiFetch<ApiTeacherProgressDetail>(`/api/teacher/progress/${student.id}`)
      .then((data) => {
        setRealDetail(data);
      })
      .catch((err: unknown) => {
        setRealDetailError(err instanceof Error ? err.message : 'Unable to load student details.');
      })
      .finally(() => {
        setRealDetailLoading(false);
      });
  };

  if (!isMock) {
    if (studentsQuery.isLoading || batchesQuery.isLoading) {
      return <QuerySkeleton text="Loading student roster…" />;
    }
    if (studentsQuery.error) {
      return (
        <QueryError
          error={studentsQuery.error}
          onRetry={() => { void studentsQuery.refetch(); }}
        />
      );
    }

    const apiStudents = studentsQuery.data ?? [];
    const apiBatches = batchesQuery.data ?? [];

    return (
      <div className="space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
          <p className="text-xs text-[#737B75]">Roster</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Assigned Students
          </h1>
          <p className="text-sm text-[#525D56]">
            Students enrolled in your assigned batches, including time zones and submission activity.
          </p>
        </div>

        <DataTable
          data={apiStudents}
          rowKey={(r) => r.id}
          searchPlaceholder="Search student by name or email..."
          searchableText={(r) => `${r.fullName} ${r.email} ${r.timeZone}`}
          filterOptions={apiBatches.map((b) => ({ label: b.code, value: b.id }))}
          filterValue={(r) => r.batchId}
          columns={[
            {
              key: 'student',
              header: 'Student',
              render: (r) => (
                <div>
                  <p className="font-medium text-[#202923]">{r.fullName}</p>
                  <p className="text-xs text-[#737B75]">{r.email}</p>
                </div>
              ),
            },
            {
              key: 'batch',
              header: 'Batch',
              render: (r) => (
                <span className="font-mono-tabular text-xs text-[#173D35]">
                  {apiBatches.find((b) => b.id === r.batchId)?.code ?? r.batchId}
                </span>
              ),
            },
            {
              key: 'tz',
              header: 'Local Time Zone',
              render: (r) => <span className="text-xs text-[#525D56]">{r.timeZone}</span>,
            },
            {
              key: 'streak',
              header: 'Daily Streak',
              align: 'right' as const,
              render: (r) => (
                <span className="font-mono-tabular text-xs text-[#202923]">
                  {r.dailyThathbeetStreak}d
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={(r.status === 'active' ? 'active' : 'on_leave') as 'active' | 'on_leave'} />,
            },
            {
              key: 'inspect',
              header: 'Profile',
              align: 'right' as const,
              render: (r) => (
                <Button variant="outline" size="sm" onClick={() => openRealDetail(r)}>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect</span>
                </Button>
              ),
            },
          ]}
        />

        <Modal
          open={Boolean(selectedRealStudent)}
          onClose={() => { setSelectedRealStudent(null); setRealDetail(null); }}
          title={selectedRealStudent?.fullName ?? 'Student Details'}
          description={
            selectedRealStudent
              ? `${apiBatches.find((b) => b.id === selectedRealStudent.batchId)?.name ?? ''} · ${selectedRealStudent.timeZone}`
              : undefined
          }
          footer={
            <Button variant="primary" size="sm" onClick={() => { setSelectedRealStudent(null); setRealDetail(null); }}>
              Close
            </Button>
          }
        >
          {realDetailLoading ? (
            <div className="space-y-3">
              <InlineLoading message="Loading student details…" />
              {[1, 2, 3].map((item) => <Skeleton key={item} className="h-16 rounded-lg" />)}
            </div>
          ) : realDetailError ? (
            <p className="text-sm text-[#B42318]">{realDetailError}</p>
          ) : realDetail ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 text-xs">
                <div>
                  <p className="text-[#737B75]">Progress</p>
                  <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                    {realDetail.student.progressPercentage}%
                  </p>
                </div>
                <div>
                  <p className="text-[#737B75]">Assignments Completed</p>
                  <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                    {realDetail.student.completedAssignments} / {realDetail.student.totalAssigned}
                  </p>
                </div>
                <div>
                  <p className="text-[#737B75]">Daily Streak</p>
                  <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                    {realDetail.student.dailyThathbeetStreak}d
                  </p>
                </div>
                <div>
                  <p className="text-[#737B75]">Submitted</p>
                  <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                    {realDetail.metrics.submitted}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#173D35]">
                  Recent Submissions ({realDetail.submissions.length})
                </p>
                {realDetail.submissions.slice(0, 8).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#202923]">{s.portionLabel}</p>
                      <p className="text-[#737B75]">{s.mutoonTitle}</p>
                    </div>
                    <StatusBadge status={s.status === 'submitted' ? 'submitted' : 'not_submitted'} />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Modal>
      </div>
    );
  }

  // ── Mock branch ──────────────────────────────────────────────────────────────

  const assignedStudents = students.filter((s) =>
    activeTeacher.assignedBatchIds.includes(s.batchId)
  );
  const assignedBatches = batches.filter((b) =>
    activeTeacher.assignedBatchIds.includes(b.id)
  );

  const selectedSubs = selectedStudent
    ? submissions.filter((sub) => sub.studentId === selectedStudent.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Roster · {activeTeacher.fullName}</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Assigned Students
        </h1>
        <p className="text-sm text-[#525D56]">
          Students enrolled in batches assigned to you, including time zones, recital circles, and
          submission counts.
        </p>
      </div>

      <DataTable
        data={assignedStudents}
        rowKey={(r) => r.id}
        searchPlaceholder="Search student by name or email..."
        searchableText={(r) => `${r.fullName} ${r.email} ${r.timeZone}`}
        filterOptions={assignedBatches.map((b) => ({ label: b.code, value: b.id }))}
        filterValue={(r) => r.batchId}
        columns={[
          {
            key: 'student',
            header: 'Student',
            render: (r) => (
              <div>
                <p className="font-medium text-[#202923]">{r.fullName}</p>
                <p className="text-xs text-[#737B75]">{r.email}</p>
              </div>
            ),
          },
          {
            key: 'batch',
            header: 'Batch',
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#173D35]">
                {batches.find((b) => b.id === r.batchId)?.code}
              </span>
            ),
          },
          {
            key: 'tz',
            header: 'Local Time Zone',
            render: (r) => <span className="text-xs text-[#525D56]">{r.timeZone}</span>,
          },
          {
            key: 'streak',
            header: 'Daily Streak',
            align: 'right' as const,
            render: (r) => (
              <span className="font-mono-tabular text-xs text-[#202923]">
                {r.dailyThathbeetStreak}d
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: () => <StatusBadge status="active" />,
          },
          {
            key: 'inspect',
            header: 'Profile',
            align: 'right' as const,
            render: (r) => (
              <Button variant="outline" size="sm" onClick={() => setSelectedStudent(r)}>
                <Eye className="w-3.5 h-3.5" />
                <span>Inspect</span>
              </Button>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName ?? 'Student Details'}
        description={
          selectedStudent
            ? `${batches.find((b) => b.id === selectedStudent.batchId)?.name ?? ''} · ${
                selectedStudent.timeZone
              }`
            : undefined
        }
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedStudent(null)}>
            Close
          </Button>
        }
      >
        {selectedStudent && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 text-xs">
              <div>
                <p className="text-[#737B75]">Recital Group</p>
                <p className="font-medium text-[#202923] mt-0.5">
                  {recitalGroups.find((g) => g.id === selectedStudent.recitalGroupId)?.name ??
                    'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-[#737B75]">Assignments Completed</p>
                <p className="font-mono-tabular font-medium text-[#202923] mt-0.5">
                  {selectedStudent.completedAssignments} / {selectedStudent.totalAssigned}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#173D35]">
                Recent Audio Submissions ({selectedSubs.length})
              </p>
              {selectedSubs.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-[#202923]">{s.portionLabel}</p>
                    <p className="text-[#737B75]">{s.mutoonTitle}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
