'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, KeyRound, Trash2, UserPlus, X } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Button } from '@/components/ui/Button';
import { DataColumn, DataTable } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { useAdminStudents } from '@/hooks/admin/useAdminStudents';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminRecitalGroups } from '@/hooks/admin/useAdminRecitalGroups';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiAdminStudentRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminStudentsPage() {
  const studentsQ = useAdminStudents();
  const batchesQ = useAdminBatches();
  const groupsQ = useAdminRecitalGroups();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<ApiAdminStudentRow | null>(null);
  const [deleteStudent, setDeleteStudent] = useState<ApiAdminStudentRow | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [batchId, setBatchId] = useState('');
  const [recitalGroupId, setRecitalGroupId] = useState('');
  const [timeZone, setTimeZone] = useState('');
  const [status, setStatus] = useState('active');

  if (studentsQ.isLoading || batchesQ.isLoading || groupsQ.isLoading) {
    return <QuerySkeleton text="Loading students…" />;
  }
  if (studentsQ.error) {
    return <QueryError error={studentsQ.error} onRetry={() => void studentsQ.refetch()} />;
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }
  if (groupsQ.error) {
    return <QueryError error={groupsQ.error} onRetry={() => void groupsQ.refetch()} />;
  }

  const students = studentsQ.data?.data ?? [];
  const batches = batchesQ.data ?? [];
  const recitalGroups = groupsQ.data ?? [];

  const openAddModal = () => {
    setEditingStudent(null);
    const defaultBatch = batches[0];
    const defaultGroup = recitalGroups.find((g) => g.batchId === defaultBatch?.id) ?? recitalGroups[0];
    setFullName('');
    setEmail('');
    setBatchId(defaultBatch?.id ?? '');
    setRecitalGroupId(defaultGroup?.id ?? '');
    setTimeZone(defaultBatch?.timeZone ?? '');
    setStatus('active');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (st: ApiAdminStudentRow) => {
    setEditingStudent(st);
    setFullName(st.fullName);
    setEmail(st.email);
    setBatchId(st.batchId);
    setRecitalGroupId(st.recitalGroupId ?? '');
    setTimeZone(st.timeZone);
    setStatus(st.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleBatchChange = (nextBatchId: string) => {
    setBatchId(nextBatchId);
    const matchedGroup = recitalGroups.find((g) => g.batchId === nextBatchId);
    if (matchedGroup) setRecitalGroupId(matchedGroup.id);
    const nextBatch = batches.find((b) => b.id === nextBatchId);
    if (nextBatch) setTimeZone(nextBatch.timeZone);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent && (!fullName.trim() || !email.trim())) {
      setFormError('Please provide the student full name and email address.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      if (editingStudent) {
        await apiFetch(`/api/admin/students/${editingStudent.id}`, {
          method: 'PUT',
          body: { batchId, recitalGroupId: recitalGroupId || undefined, timeZone, status },
        });
        await queryClient.invalidateQueries({ queryKey: ['admin', 'students'] });
        setNotice(`Updated cohort & status for ${editingStudent.fullName}.`);
        setModalOpen(false);
      } else {
        const result = await apiFetch<{ user: unknown; profile: unknown; tempPassword: string }>(
          '/api/admin/students',
          {
            method: 'POST',
            body: {
              email: email.trim(),
              fullName: fullName.trim(),
              batchId,
              timeZone,
              recitalGroupId: recitalGroupId || undefined,
            },
          },
        );
        await queryClient.invalidateQueries({ queryKey: ['admin', 'students'] });
        setTempPassword(result.tempPassword);
        setModalOpen(false);
        setNotice(`Enrolled ${fullName.trim()} into Sabeelun Najaah.`);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const availableGroupsForBatch = recitalGroups.filter((g) => g.batchId === batchId);

  const handleDeleteStudent = async () => {
    if (!deleteStudent) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/students/${deleteStudent.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'students'] });
      setNotice(`Permanently removed ${deleteStudent.fullName} from the system.`);
      setDeleteStudent(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Student deletion was prevented.');
      setDeleteStudent(null);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<ApiAdminStudentRow>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.fullName}</p>
          <p className="text-xs text-[#737B75]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Batch & Recital Group',
      render: (row) => {
        const batch = batches.find((b) => b.id === row.batchId);
        const group = recitalGroups.find((g) => g.id === row.recitalGroupId);
        return (
          <div>
            <p className="text-xs font-mono-tabular font-medium text-[#173D35]">
              {batch?.code ?? 'Unassigned'}
            </p>
            <p className="text-xs text-[#737B75]">{group?.name ?? 'No recital circle'}</p>
          </div>
        );
      },
    },
    {
      key: 'tz',
      header: 'Time Zone',
      render: (row) => <span className="text-xs text-[#525D56]">{row.timeZone}</span>,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#202923]">
          {row.completedAssignments}/{row.totalAssigned} tasks · {row.dailyThathbeetStreak}d streak
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status as 'active'} />,
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openEditModal(row)}>
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteStudent(row)}>
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Student Directory · {studentsQ.data?.total ?? students.length} Tracked Profiles
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Student Enrollment &amp; Placement
          </h1>
          <p className="text-sm text-[#525D56]">
            Enroll new students, assign recital circles, transfer batches, and manage active status.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Enroll Student</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {tempPassword && (
        <div className="relative rounded-xl border border-[#C2DFD2] bg-[#EFF7F3] p-5 space-y-3">
          <button
            type="button"
            onClick={() => setTempPassword(null)}
            className="absolute top-3 right-3 text-[#737B75] hover:text-[#202923]"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1E6B4B]">
            <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Temporary password generated</span>
          </div>
          <p className="font-mono-tabular text-base font-bold tracking-widest text-[#173D35] bg-[#FFFFFF] border border-[#C2DFD2] rounded-lg px-4 py-3 select-all">
            {tempPassword}
          </p>
          <p className="text-xs text-[#525D56]">
            Share this securely with the student. It will not be shown again.
          </p>
        </div>
      )}

      <DataTable
        data={students}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search student name or email..."
        searchableText={(row) => `${row.fullName} ${row.email} ${row.timeZone}`}
        filterOptions={batches.map((b) => ({ label: b.code, value: b.id }))}
        filterValue={(row) => row.batchId}
        emptyTitle="No students in this batch"
        emptyDescription="Use Enroll Student above to place a student into this cohort."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.fullName}` : 'Enroll New Student'}
        description="Assign batch placement, recital circle, and local time zone."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {!editingStudent && (
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">Student Identity</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldWrapper label="Full Name" htmlFor="st-name" required>
                  <Input
                    id="st-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Maryam Siddiqui"
                  />
                </FieldWrapper>
                <FieldWrapper label="Email" htmlFor="st-email" required>
                  <Input
                    id="st-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@sabeel.edu"
                  />
                </FieldWrapper>
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Placement & Status</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Assigned Batch" htmlFor="st-batch" required>
                <Select
                  id="st-batch"
                  value={batchId}
                  onChange={(e) => handleBatchChange(e.target.value)}
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>

              <FieldWrapper label="Recital Circle" htmlFor="st-group">
                <Select
                  id="st-group"
                  value={recitalGroupId}
                  onChange={(e) => setRecitalGroupId(e.target.value)}
                >
                  <option value="">None</option>
                  {(availableGroupsForBatch.length > 0
                    ? availableGroupsForBatch
                    : recitalGroups
                  ).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Time Zone" htmlFor="st-tz" required>
                <Input
                  id="st-tz"
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                />
              </FieldWrapper>

              {editingStudent && (
                <FieldWrapper label="Enrollment Status" htmlFor="st-status">
                  <Select
                    id="st-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="on_leave">On Leave</option>
                  </Select>
                </FieldWrapper>
              )}
            </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              {editingStudent ? 'Save Changes' : 'Confirm Enrollment'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteStudent)}
        onClose={() => setDeleteStudent(null)}
        onConfirm={() => void handleDeleteStudent()}
        title={`Delete ${deleteStudent?.fullName ?? 'student'}?`}
        message="This will permanently remove the student account and all associated data. This action cannot be undone."
        confirmLabel="Delete Student"
        variant="danger"
      />
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';
import { StudentProfile } from '@/types/domain';

function MockAdminStudentsPage() {
  const { students, batches, recitalGroups, createStudentMock, updateStudentMock, deleteStudentMock } = useSabeel();

  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [deleteStudent, setDeleteStudent] = useState<StudentProfile | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [batchId, setBatchId] = useState(batches[0]?.id ?? 'batch-03');
  const [recitalGroupId, setRecitalGroupId] = useState(recitalGroups[0]?.id ?? '');
  const [timeZone, setTimeZone] = useState('Asia/Karachi (PKT)');
  const [status, setStatus] = useState<StudentProfile['status']>('active');
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingStudent(null);
    const defaultBatch = batches[0];
    const defaultGroup = recitalGroups.find((g) => g.batchId === defaultBatch?.id) ?? recitalGroups[0];
    setFullName('');
    setEmail('');
    setBatchId(defaultBatch?.id ?? '');
    setRecitalGroupId(defaultGroup?.id ?? '');
    setTimeZone(defaultBatch?.timeZone ?? 'Asia/Karachi (PKT)');
    setStatus('active');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (st: StudentProfile) => {
    setEditingStudent(st);
    setFullName(st.fullName);
    setEmail(st.email);
    setBatchId(st.batchId);
    setRecitalGroupId(st.recitalGroupId);
    setTimeZone(st.timeZone);
    setStatus(st.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleBatchChange = (nextBatchId: string) => {
    setBatchId(nextBatchId);
    const matchedGroup = recitalGroups.find((g) => g.batchId === nextBatchId);
    if (matchedGroup) {
      setRecitalGroupId(matchedGroup.id);
    }
    const nextBatch = batches.find((b) => b.id === nextBatchId);
    if (nextBatch) {
      setTimeZone(nextBatch.timeZone);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent && (!fullName.trim() || !email.trim())) {
      setFormError('Please provide the student full name and email address.');
      return;
    }

    if (editingStudent) {
      updateStudentMock({
        studentId: editingStudent.id,
        batchId,
        recitalGroupId,
        status,
        timeZone: timeZone.trim(),
      });
      setNotice(`Updated cohort & status for ${editingStudent.fullName}.`);
    } else {
      createStudentMock({
        fullName: fullName.trim(),
        email: email.trim(),
        batchId,
        recitalGroupId,
        timeZone: timeZone.trim(),
      });
      setNotice(`Enrolled ${fullName.trim()} into Sabeelun Najaah.`);
    }
    setModalOpen(false);
  };

  const handleDeleteStudent = () => {
    if (!deleteStudent) return;
    deleteStudentMock(deleteStudent.id);
    setNotice(`Permanently removed ${deleteStudent.fullName} from the system.`);
    setDeleteStudent(null);
  };

  const columns: DataColumn<StudentProfile>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-medium text-[#202923]">{row.fullName}</p>
          <p className="text-xs text-[#737B75]">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Batch & Recital Group',
      render: (row) => {
        const batch = batches.find((b) => b.id === row.batchId);
        const group = recitalGroups.find((g) => g.id === row.recitalGroupId);
        return (
          <div>
            <p className="text-xs font-mono-tabular font-medium text-[#173D35]">
              {batch?.code ?? 'Unassigned'} · {batch?.level}
            </p>
            <p className="text-xs text-[#737B75]">{group?.name ?? 'No recital circle'}</p>
          </div>
        );
      },
    },
    {
      key: 'tz',
      header: 'Time Zone',
      render: (row) => <span className="text-xs text-[#525D56]">{row.timeZone}</span>,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (row) => (
        <div className="text-xs font-mono-tabular text-[#202923]">
          {row.completedAssignments}/{row.totalAssigned} tasks · {row.dailyThathbeetStreak}d streak
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Manage',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => openEditModal(row)}>
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit</span>
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteStudent(row)}>
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  const availableGroupsForBatch = recitalGroups.filter((g) => g.batchId === batchId);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Student Directory · {students.length} Tracked Profiles
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Student Enrollment &amp; Placement
          </h1>
          <p className="text-sm text-[#525D56]">
            Enroll new students, assign recital circles, transfer batches, and manage active status.
          </p>
        </div>

        <Button onClick={openAddModal}>
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Enroll Student</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <DataTable
        data={students}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search student name or email..."
        searchableText={(row) => `${row.fullName} ${row.email} ${row.timeZone}`}
        filterOptions={batches.map((b) => ({ label: b.code, value: b.id }))}
        filterValue={(row) => row.batchId}
        emptyTitle="No students in this batch"
        emptyDescription="Use Enroll Student above to place a student into this cohort."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.fullName}` : 'Enroll New Student'}
        description="Assign batch placement, recital circle, and local time zone."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {!editingStudent && (
            <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
              <h3 className="text-sm font-semibold text-[#202923]">Student Identity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Full Name" htmlFor="st-name" required>
                <Input
                  id="st-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Maryam Siddiqui"
                />
              </FieldWrapper>
              <FieldWrapper label="Email" htmlFor="st-email" required>
                <Input
                  id="st-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@sabeel.edu"
                />
              </FieldWrapper>
            </div>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Placement & Status</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Assigned Batch" htmlFor="st-batch" required>
              <Select
                id="st-batch"
                value={batchId}
                onChange={(e) => handleBatchChange(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Recital Circle" htmlFor="st-group">
              <Select
                id="st-group"
                value={recitalGroupId}
                onChange={(e) => setRecitalGroupId(e.target.value)}
              >
                {(availableGroupsForBatch.length > 0 ? availableGroupsForBatch : recitalGroups).map(
                  (g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  )
                )}
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Time Zone" htmlFor="st-tz" required>
              <Input
                id="st-tz"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
              />
            </FieldWrapper>

            {editingStudent && (
              <FieldWrapper label="Enrollment Status" htmlFor="st-status">
                <Select
                  id="st-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StudentProfile['status'])}
                >
                  <option value="active">Active</option>
                  <option value="on_leave">On Leave</option>
                </Select>
              </FieldWrapper>
            )}
          </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              {editingStudent ? 'Save Changes' : 'Confirm Enrollment'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteStudent)}
        onClose={() => setDeleteStudent(null)}
        onConfirm={handleDeleteStudent}
        title={`Delete ${deleteStudent?.fullName ?? 'student'}?`}
        message="This will permanently remove the student account and all associated data. This action cannot be undone."
        confirmLabel="Delete Student"
        variant="danger"
      />
    </div>
  );
}

export default function AdminStudentsPage() {
  if (!isMock) return <RealAdminStudentsPage />;
  return <MockAdminStudentsPage />;
}
