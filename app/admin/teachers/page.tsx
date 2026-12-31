'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, GraduationCap, KeyRound, Plus, Search, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { useAdminTeachers } from '@/hooks/admin/useAdminTeachers';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiAdminTeacherRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminTeachersPage() {
  const teachersQ = useAdminTeachers();
  const batchesQ = useAdminBatches();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [assignTeacher, setAssignTeacher] = useState<ApiAdminTeacherRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editTeacher, setEditTeacher] = useState<ApiAdminTeacherRow | null>(null);
  const [deleteTeacher, setDeleteTeacher] = useState<ApiAdminTeacherRow | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editTimeZone, setEditTimeZone] = useState('');

  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('Mutoon Instructor & Reviewer');
  const [email, setEmail] = useState('');
  const [timeZone, setTimeZone] = useState('Asia/Riyadh (UTC+3)');
  const [disciplines, setDisciplines] = useState('Aqeedah, Hadith');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  if (teachersQ.isLoading || batchesQ.isLoading) {
    return <QuerySkeleton text="Loading teachers…" />;
  }
  if (teachersQ.error) {
    return <QueryError error={teachersQ.error} onRetry={() => void teachersQ.refetch()} />;
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }

  const teachers = teachersQ.data ?? [];
  const batches = batchesQ.data ?? [];
  const visibleTeachers = teachers.filter((teacher) =>
    `${teacher.fullName} ${teacher.email} ${teacher.title}`.toLowerCase().includes(search.toLowerCase()),
  );

  const openAddModal = () => {
    setFullName('');
    setTitle('Mutoon Instructor & Reviewer');
    setEmail('');
    setTimeZone('Asia/Riyadh (UTC+3)');
    setDisciplines('Aqeedah, Hadith');
    setSelectedBatchIds([]);
    setFormError(null);
    setAddOpen(true);
  };

  const openAssignModal = (teacher: ApiAdminTeacherRow) => {
    setAssignTeacher(teacher);
    setSelectedBatchIds(teacher.batchIds ?? []);
    setFormError(null);
  };

  const toggleBatch = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id],
    );
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      setFormError('Please provide teacher full name and email.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await apiFetch<{ user: unknown; profile: unknown; tempPassword: string }>(
        '/api/admin/teachers',
        {
          method: 'POST',
          body: {
            email: email.trim(),
            fullName: fullName.trim(),
            title: title.trim() || 'Mutoon Instructor',
            timeZone: timeZone.trim(),
            focusDisciplines: disciplines
              .split(',')
              .map((d) => d.trim())
              .filter(Boolean),
            batchIds: selectedBatchIds,
          },
        },
      );
      await queryClient.invalidateQueries({ queryKey: ['admin', 'teachers'] });
      setTempPassword(result.tempPassword);
      setAddOpen(false);
      setNotice(`Added instructor ${fullName.trim()} to faculty roster.`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBatchAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTeacher) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch(`/api/admin/teachers/${assignTeacher.id}/batches`, {
        method: 'PUT',
        body: { batchIds: selectedBatchIds },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'teachers'] });
      setNotice(`Updated batch assignments for ${assignTeacher.fullName}.`);
      setAssignTeacher(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditTeacher = (teacher: ApiAdminTeacherRow) => {
    setEditTeacher(teacher);
    setEditFullName(teacher.fullName);
    setEditTitle(teacher.title);
    setEditTimeZone(teacher.timeZone);
    setFormError(null);
  };

  const handleEditTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTeacher) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch(`/api/admin/teachers/${editTeacher.id}`, {
        method: 'PUT',
        body: { fullName: editFullName.trim(), title: editTitle.trim(), timeZone: editTimeZone.trim() },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'teachers'] });
      setNotice(`Updated ${editFullName.trim()}.`);
      setEditTeacher(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update teacher.');
    } finally {
      setSubmitting(false);
    }
  };

  const setTeacherActive = async (teacher: ApiAdminTeacherRow, isActive: boolean) => {
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch(`/api/admin/teachers/${teacher.id}`, { method: 'PUT', body: { isActive } });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'teachers'] });
      setNotice(isActive ? `Reactivated ${teacher.fullName}.` : `Deactivated ${teacher.fullName}. Batch assignments were removed.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to change teacher status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!deleteTeacher) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/teachers/${deleteTeacher.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'teachers'] });
      setNotice(`Permanently deleted ${deleteTeacher.fullName}.`);
      setDeleteTeacher(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Teacher deletion was prevented.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Supervision &amp; Faculty · {teachers.length} Instructors
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Teacher &amp; Supervisor Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Onboard teachers and assign lead supervision or audio review duties across cohorts.
          </p>
        </div>
        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Teacher</span>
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
            Share this securely with the teacher. It will not be shown again.
          </p>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737B75]" />
        <Input
          aria-label="Search teachers"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, email, or role"
          className="pl-9"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleTeachers.map((teacher) => {
          const assigned = batches.filter((b) => (teacher.batchIds ?? []).includes(b.id));
          return (
            <Card key={teacher.id}>
              {/* Header: name + subtitle */}
              <div className="pb-4 border-b border-[#E7E9E3] space-y-1">
                <h2 className="text-lg font-semibold text-[#202923]">{teacher.fullName}</h2>
                <p className="text-sm text-[#737B75]">{teacher.title} · {teacher.timeZone}</p>
              </div>

              {/* Action buttons — wrappable row, never clips */}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => openEditTeacher(teacher)}>
                  <Edit3 className="w-3.5 h-3.5" /> <span>Edit</span>
                </Button>
                <Button variant="outline" size="sm" onClick={() => openAssignModal(teacher)}>
                  <GraduationCap className="w-3.5 h-3.5" /> <span>Assign</span>
                </Button>
                {teacher.isActive ? (
                  <Button variant="outline" size="sm" onClick={() => void setTeacherActive(teacher, false)}>
                    <UserX className="w-3.5 h-3.5" /> <span>Deactivate</span>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => void setTeacherActive(teacher, true)}>
                    <UserCheck className="w-3.5 h-3.5" /> <span>Reactivate</span>
                  </Button>
                )}
                <Button variant="danger" size="sm" onClick={() => setDeleteTeacher(teacher)}>
                  <Trash2 className="w-3.5 h-3.5" /> <span>Delete</span>
                </Button>
              </div>

              {/* Card body */}
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-xs text-[#737B75]">
                  Email: <span className="text-[#202923]">{teacher.email}</span> · Focus:{' '}
                  <span className="text-[#202923]">{teacher.focusDisciplines.join(', ')}</span>
                </p>
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1.5">
                  <p className="text-xs font-medium text-[#737B75]">
                    Assigned Batches ({assigned.length})
                  </p>
                  {assigned.length === 0 ? (
                    <p className="text-xs text-[#737B75]">No cohorts assigned yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {assigned.map((b) => (
                        <p key={b.id} className="text-xs font-medium text-[#173D35]">
                          {b.code} — {b.name}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Teacher / Reviewer"
        description="Register a new instructor or supervisor."
      >
        <form onSubmit={(e) => void handleCreateTeacher(e)} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Teacher Identity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Full Name" htmlFor="t-name" required>
                <Input
                  id="t-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Ustadha Umm Ibrahim"
                />
              </FieldWrapper>
              <FieldWrapper label="Role / Title" htmlFor="t-title">
                <Input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </FieldWrapper>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldWrapper label="Email" htmlFor="t-email" required>
                <Input
                  id="t-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="instructor@sabeel.edu"
                />
              </FieldWrapper>
              <FieldWrapper label="Time Zone" htmlFor="t-tz">
                <Input
                  id="t-tz"
                  value={timeZone}
                  onChange={(e) => setTimeZone(e.target.value)}
                />
              </FieldWrapper>
            </div>
            <FieldWrapper label="Focus Disciplines" htmlFor="t-disc">
              <Input
                id="t-disc"
                value={disciplines}
                onChange={(e) => setDisciplines(e.target.value)}
              />
            </FieldWrapper>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Teacher</span>
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTeacher)}
        onClose={() => setAssignTeacher(null)}
        title={`Assign Batches — ${assignTeacher?.fullName ?? ''}`}
        description="Select which cohorts this teacher supervises or reviews."
      >
        <form onSubmit={(e) => void handleSaveBatchAssignment(e)} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          <div className="space-y-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
            {batches.map((b) => (
              <label
                key={b.id}
                className="flex items-center gap-2.5 text-sm text-[#202923] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedBatchIds.includes(b.id)}
                  onChange={() => toggleBatch(b.id)}
                  className="accent-[#173D35]"
                />
                <span>
                  {b.code} — {b.name}
                </span>
              </label>
            ))}
          </div>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setAssignTeacher(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              Save Assignments
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editTeacher)}
        onClose={() => setEditTeacher(null)}
        title={`Edit Teacher — ${editTeacher?.fullName ?? ''}`}
        description="Update teacher account information."
      >
        <form onSubmit={(event) => void handleEditTeacher(event)} className="space-y-4">
          {formError && (
            <div className="text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Full Name" htmlFor="edit-teacher-name" required>
              <Input id="edit-teacher-name" value={editFullName} onChange={(event) => setEditFullName(event.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="Role / Title" htmlFor="edit-teacher-title" required>
              <Input id="edit-teacher-title" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Time Zone" htmlFor="edit-teacher-zone" required>
            <Input id="edit-teacher-zone" value={editTimeZone} onChange={(event) => setEditTimeZone(event.target.value)} />
          </FieldWrapper>
          <div className="flex justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setEditTeacher(null)}>Cancel</Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTeacher)}
        onClose={() => setDeleteTeacher(null)}
        onConfirm={() => void handleDeleteTeacher()}
        title={`Delete ${deleteTeacher?.fullName ?? 'teacher'}?`}
        message={
          deleteTeacher?.protectedRecordCount
            ? 'Permanent deletion is blocked because this teacher has historical or protected teaching records. Deactivate the account and remove active batch assignments instead.'
            : 'Permanent deletion is allowed only if no protected teaching records remain. This confirmation cannot be undone.'
        }
        confirmLabel="Delete Teacher"
        variant="danger"
      />
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

import { useSabeel } from '@/features/authentication/SabeelProvider';
import { TeacherProfile } from '@/types/domain';

function MockAdminTeachersPage() {
  const { teachers, batches, createTeacherMock, updateTeacherBatchesMock } = useSabeel();

  const [notice, setNotice] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [assignTeacher, setAssignTeacher] = useState<TeacherProfile | null>(null);

  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('Mutoon Instructor & Reviewer');
  const [email, setEmail] = useState('');
  const [timeZone, setTimeZone] = useState('Asia/Riyadh (UTC+3)');
  const [disciplines, setDisciplines] = useState('Aqeedah, Hadith');
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = () => {
    setFullName('');
    setTitle('Mutoon Instructor & Reviewer');
    setEmail('');
    setTimeZone('Asia/Riyadh (UTC+3)');
    setDisciplines('Aqeedah, Hadith');
    setSelectedBatchIds([]);
    setFormError(null);
    setAddOpen(true);
  };

  const openAssignModal = (teacher: TeacherProfile) => {
    setAssignTeacher(teacher);
    setSelectedBatchIds(teacher.assignedBatchIds);
  };

  const toggleBatch = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const handleCreateTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      setFormError('Please provide teacher full name and email.');
      return;
    }
    createTeacherMock({
      fullName: fullName.trim(),
      title: title.trim() || 'Mutoon Instructor',
      email: email.trim(),
      assignedBatchIds: selectedBatchIds,
      timeZone: timeZone.trim(),
      focusDisciplines: disciplines
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean),
    });
    setNotice(`Added instructor ${fullName.trim()} to faculty roster.`);
    setAddOpen(false);
  };

  const handleSaveBatchAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTeacher) return;
    updateTeacherBatchesMock(assignTeacher.id, selectedBatchIds);
    setNotice(`Updated batch assignments for ${assignTeacher.fullName}.`);
    setAssignTeacher(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Supervision &amp; Faculty · {teachers.length} Instructors
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Teacher &amp; Supervisor Management
          </h1>
          <p className="text-sm text-[#525D56]">
            Onboard teachers and assign lead supervision or audio review duties across cohorts.
          </p>
        </div>

        <Button onClick={openAddModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Teacher</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {teachers.map((teacher) => {
          const assigned = batches.filter((b) => teacher.assignedBatchIds.includes(b.id));
          return (
            <Card key={teacher.id}>
              <CardHeader
                title={teacher.fullName}
                subtitle={`${teacher.title} · ${teacher.timeZone}`}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openAssignModal(teacher)}
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Assign Batches</span>
                  </Button>
                }
              />
              <div className="mt-4 space-y-3 text-sm">
                <p className="text-xs text-[#737B75]">
                  Email: <span className="text-[#202923]">{teacher.email}</span> · Focus:{' '}
                  <span className="text-[#202923]">{teacher.focusDisciplines.join(', ')}</span>
                </p>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1.5">
                  <p className="text-xs font-medium text-[#737B75]">
                    Assigned Batches ({assigned.length})
                  </p>
                  {assigned.length === 0 ? (
                    <p className="text-xs text-[#737B75]">No cohorts assigned yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {assigned.map((b) => (
                        <p key={b.id} className="text-xs font-medium text-[#173D35]">
                          {b.code} — {b.name}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Teacher / Reviewer"
        description="Register a new instructor or supervisor and assign their initial batches."
      >
        <form onSubmit={handleCreateTeacher} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <section className="space-y-3 border-b border-[#E7E9E3] pb-4">
            <h3 className="text-sm font-semibold text-[#202923]">Teacher Identity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Full Name" htmlFor="t-name" required>
              <Input
                id="t-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Ustadha Umm Ibrahim"
              />
            </FieldWrapper>
            <FieldWrapper label="Role / Title" htmlFor="t-title">
              <Input
                id="t-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Email" htmlFor="t-email" required>
              <Input
                id="t-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="instructor@sabeel.edu"
              />
            </FieldWrapper>
            <FieldWrapper label="Time Zone" htmlFor="t-tz">
              <Input
                id="t-tz"
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Focus Disciplines" htmlFor="t-disc">
            <Input
              id="t-disc"
              value={disciplines}
              onChange={(e) => setDisciplines(e.target.value)}
            />
          </FieldWrapper>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#202923]">Batch Assignment</h3>
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#202923]">Assign Batches</p>
            <div className="space-y-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3">
              {batches.map((b) => (
                <label
                  key={b.id}
                  className="flex items-center gap-2 text-xs text-[#202923] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedBatchIds.includes(b.id)}
                    onChange={() => toggleBatch(b.id)}
                    className="accent-[#173D35]"
                  />
                  <span>
                    {b.code} — {b.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Teacher</span>
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTeacher)}
        onClose={() => setAssignTeacher(null)}
        title={`Assign Batches — ${assignTeacher?.fullName ?? ''}`}
        description="Select which cohorts this teacher supervises or reviews."
      >
        <form onSubmit={handleSaveBatchAssignment} className="space-y-4">
          <div className="space-y-2 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
            {batches.map((b) => (
              <label
                key={b.id}
                className="flex items-center gap-2.5 text-sm text-[#202923] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedBatchIds.includes(b.id)}
                  onChange={() => toggleBatch(b.id)}
                  className="accent-[#173D35]"
                />
                <span>
                  {b.code} — {b.name}
                </span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setAssignTeacher(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Assignments
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminTeachersPage() {
  if (!isMock) return <RealAdminTeachersPage />;
  return <MockAdminTeachersPage />;
}
