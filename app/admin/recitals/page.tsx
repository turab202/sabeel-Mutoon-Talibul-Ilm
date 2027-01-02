'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Plus,
  Users,
  Video,
} from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { useAdminRecitalGroups } from '@/hooks/admin/useAdminRecitalGroups';
import { useAdminRecitalSessions } from '@/hooks/admin/useAdminRecitalSessions';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminTeachers } from '@/hooks/admin/useAdminTeachers';
import { useAdminStudents } from '@/hooks/admin/useAdminStudents';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiRecitalGroupRow, ApiRecitalSessionRow } from '@/types/api';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import type { RecitalParticipationStatus, RecitalSession } from '@/types/domain';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const TIMEZONES = [
  'Asia/Karachi',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Asia/Kuwait',
  'Asia/Dhaka',
  'Asia/Kolkata',
  'Africa/Cairo',
  'Europe/London',
  'America/New_York',
  'UTC',
];

type GroupFormState = {
  name: string;
  batchId: string;
  teacherId: string;
  dayOfWeek: string;
  timeUtc: string;
  displaySchedule: string;
  timeZone: string;
  zoomMeetingLink: string;
};

const EMPTY_GROUP: GroupFormState = {
  name: '',
  batchId: '',
  teacherId: '',
  dayOfWeek: 'Saturday',
  timeUtc: '',
  displaySchedule: '',
  timeZone: 'Asia/Karachi',
  zoomMeetingLink: '',
};

type AttendanceEntry = {
  studentId: string;
  participated: boolean;
  recitedFullMatn: boolean;
  oralExamMark: string;
  teacherNotes: string;
  savedAt: Date | null;   // non-null once auto-saved to DB
  saving: boolean;        // true while the auto-save request is in flight
};

function RealAdminRecitalsPage() {
  const groupsQ = useAdminRecitalGroups();
  const sessionsQ = useAdminRecitalSessions();
  const batchesQ = useAdminBatches();
  const teachersQ = useAdminTeachers();
  const studentsQ = useAdminStudents(undefined, { enabled: true });
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);

  // Group create/edit modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ApiRecitalGroupRow | null>(null);
  const [groupForm, setGroupForm] = useState<GroupFormState>(EMPTY_GROUP);
  const [groupSaving, setGroupSaving] = useState(false);
  const [groupFormError, setGroupFormError] = useState<string | null>(null);

  // Attendance report modal
  const [attendSession, setAttendSession] = useState<ApiRecitalSessionRow | null>(null);
  const [attendanceEntries, setAttendanceEntries] = useState<Map<string, AttendanceEntry>>(new Map());
  const [attendSubmitting, setAttendSubmitting] = useState(false);
  const [attendError, setAttendError] = useState<string | null>(null);
  const [attendanceSavedSessionIds, setAttendanceSavedSessionIds] = useState<Set<string>>(new Set());

  // Schedule session modal
  const [scheduleGroup, setScheduleGroup] = useState<ApiRecitalGroupRow | null>(null);
  const [schedBatchId, setSchedBatchId] = useState('');
  const [schedDate, setSchedDate] = useState('');
  const [schedTimeLabel, setSchedTimeLabel] = useState('');
  const [schedRevision, setSchedRevision] = useState('');
  const [schedZoom, setSchedZoom] = useState('');
  const [schedInstructions, setSchedInstructions] = useState('');
  const [schedSaving, setSchedSaving] = useState(false);
  const [schedError, setSchedError] = useState<string | null>(null);

  if (groupsQ.isLoading || sessionsQ.isLoading || batchesQ.isLoading || teachersQ.isLoading) {
    return <QuerySkeleton text="Loading recital groups…" />;
  }
  if (groupsQ.error) return <QueryError error={groupsQ.error} onRetry={() => void groupsQ.refetch()} />;
  if (sessionsQ.error) return <QueryError error={sessionsQ.error} onRetry={() => void sessionsQ.refetch()} />;
  if (batchesQ.error) return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  if (teachersQ.error) return <QueryError error={teachersQ.error} onRetry={() => void teachersQ.refetch()} />;

  const groups = groupsQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const batches = batchesQ.data ?? [];
  const teachers = teachersQ.data ?? [];
  const allStudents = studentsQ.data?.data ?? [];

  const openCreateGroup = () => {
    setEditingGroup(null);
    setGroupForm({ ...EMPTY_GROUP, batchId: batches[0]?.id ?? '' });
    setGroupFormError(null);
    setGroupModalOpen(true);
  };

  const openEditGroup = (group: ApiRecitalGroupRow) => {
    setEditingGroup(group);
    setGroupForm({
      name: group.name,
      batchId: group.batchId,
      teacherId: group.teacherId ?? '',
      dayOfWeek: group.dayOfWeek,
      timeUtc: group.timeUtc,
      displaySchedule: group.displaySchedule,
      timeZone: group.timeZone,
      zoomMeetingLink: group.zoomMeetingLink,
    });
    setGroupFormError(null);
    setGroupModalOpen(true);
  };

  const handleGroupSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, batchId, dayOfWeek, timeUtc, displaySchedule, timeZone, zoomMeetingLink } = groupForm;
    if (!name.trim() || !dayOfWeek || !timeUtc.trim() || !displaySchedule.trim() || !timeZone || !zoomMeetingLink.trim()) {
      setGroupFormError('Name, day, time (UTC), display schedule, timezone, and Zoom link are all required.');
      return;
    }
    setGroupSaving(true);
    setGroupFormError(null);
    try {
      const payload = {
        name: name.trim(),
        teacherId: groupForm.teacherId || undefined,
        dayOfWeek,
        timeUtc: timeUtc.trim(),
        displaySchedule: displaySchedule.trim(),
        timeZone,
        zoomMeetingLink: zoomMeetingLink.trim(),
      };
      if (editingGroup) {
        await apiFetch(`/api/admin/recital-groups/${editingGroup.id}`, { method: 'PUT', body: payload });
        setNotice(`Updated recital group "${name.trim()}".`);
      } else {
        await apiFetch('/api/admin/recital-groups', { method: 'POST', body: payload });
        setNotice(`Created recital group "${name.trim()}".`);
      }
      await queryClient.invalidateQueries({ queryKey: ['admin', 'recital-groups'] });
      setGroupModalOpen(false);
    } catch (err) {
      setGroupFormError(err instanceof Error ? err.message : 'Failed to save group.');
    } finally {
      setGroupSaving(false);
    }
  };

  const openScheduleSession = (group: ApiRecitalGroupRow) => {
    setScheduleGroup(group);
    setSchedBatchId(batches[0]?.id ?? '');
    setSchedDate(new Date().toISOString().slice(0, 10));
    setSchedTimeLabel(group.displaySchedule);
    setSchedRevision('');
    setSchedZoom(group.zoomMeetingLink);
    setSchedInstructions('');
    setSchedError(null);
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleGroup) return;
    if (!schedBatchId || !schedDate || !schedTimeLabel.trim() || !schedRevision.trim() || !schedZoom.trim()) {
      setSchedError('Batch, date, time label, revision scope, and Zoom link are required.');
      return;
    }
    setSchedSaving(true);
    setSchedError(null);
    try {
      const newSession = await apiFetch<ApiRecitalSessionRow>('/api/admin/recital-sessions', {
        method: 'POST',
        body: {
          groupId: scheduleGroup.id,
          batchId: schedBatchId,
          date: schedDate,
          timeLabel: schedTimeLabel.trim(),
          revisionMaterial: schedRevision.trim(),
          zoomLink: schedZoom.trim(),
          instructions: schedInstructions.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'recital-sessions'] });
      setScheduleGroup(null);
      // Open Zoom in a new tab AND open attendance modal simultaneously.
      // Admin keeps both open side by side — marks each student as they recite.
      window.open(newSession.zoomLink, '_blank', 'noopener,noreferrer');
      setNotice(`Session started for ${scheduleGroup.name} on ${schedDate}. Zoom opened in a new tab — mark attendance below as students recite.`);
      openAttendModal(newSession);
    } catch (err) {
      setSchedError(err instanceof Error ? err.message : 'Failed to schedule session.');
    } finally {
      setSchedSaving(false);
    }
  };

  const openAttendModal = (session: ApiRecitalSessionRow) => {
    setAttendSession(session);
    const groupStudents = allStudents.filter((s) => s.recitalGroupId === session.groupId);
    const fallbackStudents = groupStudents.length === 0
      ? allStudents.filter((s) => s.batchId === session.batchId)
      : groupStudents;
    const entries = new Map<string, AttendanceEntry>();
    for (const s of fallbackStudents) {
      entries.set(s.id, {
        studentId: s.id, participated: false, recitedFullMatn: false,
        oralExamMark: '', teacherNotes: '', savedAt: null, saving: false,
      });
    }
    setAttendanceEntries(entries);
    setAttendError(null);
  };

  // Auto-save a single student's record immediately when any field changes.
  // Uses a functional update so it always reads the latest entry state.
  const autoSave = async (sessionId: string, studentId: string, patch: Partial<AttendanceEntry>) => {
    setAttendanceEntries((prev) => {
      const next = new Map(prev);
      const entry = next.get(studentId);
      if (entry) next.set(studentId, { ...entry, ...patch, saving: true });
      return next;
    });

    // Read the merged entry after the state update (use the patch directly)
    const current = attendanceEntries.get(studentId);
    if (!current) return;
    const merged = { ...current, ...patch };

    try {
      await apiFetch(`/api/admin/recital-sessions/${sessionId}/report`, {
        method: 'POST',
        body: {
          participations: [{
            studentId,
            participated: merged.participated,
            recitedFullMatn: merged.participated ? merged.recitedFullMatn : false,
            oralExamMark: merged.participated && merged.oralExamMark !== ''
              ? parseFloat(merged.oralExamMark) : null,
            teacherNotes: merged.teacherNotes.trim() || undefined,
          }],
        },
      });
      setAttendanceEntries((prev) => {
        const next = new Map(prev);
        const e = next.get(studentId);
        if (e) next.set(studentId, { ...e, saving: false, savedAt: new Date() });
        return next;
      });
      setAttendanceSavedSessionIds((prev) => new Set(prev).add(sessionId));
    } catch {
      setAttendanceEntries((prev) => {
        const next = new Map(prev);
        const e = next.get(studentId);
        if (e) next.set(studentId, { ...e, saving: false });
        return next;
      });
    }
  };

  const updateEntry = (studentId: string, field: keyof AttendanceEntry, value: boolean | string) => {
    if (!attendSession) return;
    const patch = { [field]: value } as Partial<AttendanceEntry>;
    // Auto-save immediately on participated toggle; debounce text fields
    void autoSave(attendSession.id, studentId, patch);
  };

  // Final "Save all" — re-submits every entry as a single batch call for completeness
  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendSession) return;
    setAttendSubmitting(true);
    setAttendError(null);
    const participations = Array.from(attendanceEntries.values()).map((entry) => ({
      studentId: entry.studentId,
      participated: entry.participated,
      recitedFullMatn: entry.participated ? entry.recitedFullMatn : false,
      oralExamMark: entry.participated && entry.oralExamMark !== ''
        ? parseFloat(entry.oralExamMark) : null,
      teacherNotes: entry.teacherNotes.trim() || undefined,
    }));
    try {
      await apiFetch(`/api/admin/recital-sessions/${attendSession.id}/report`, {
        method: 'POST',
        body: { participations },
      });
      setAttendanceSavedSessionIds((prev) => new Set(prev).add(attendSession.id));
      const participated = participations.filter((p) => p.participated).length;
      setNotice(`Attendance saved: ${participated}/${participations.length} participated on ${attendSession.date}.`);
      setAttendSession(null);
    } catch (err) {
      setAttendError(err instanceof Error ? err.message : 'Failed to save attendance.');
    } finally {
      setAttendSubmitting(false);
    }
  };

  const setField = (field: keyof GroupFormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setGroupForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Live Circles &amp; Zoom Rooms · {groups.length} Recital Groups
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Recital Groups &amp; Live Zoom Schedule
          </h1>
          <p className="text-sm text-[#525D56]">
            Manage recital circles, Zoom links, schedules, and session attendance.
          </p>
        </div>
        <Button size="sm" onClick={openCreateGroup}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Group</span>
        </Button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Group cards */}
      {groups.length === 0 ? (
        <Card>
          <p className="py-6 text-center text-sm text-[#737B75]">No recital groups yet. Click &ldquo;Create Group&rdquo; to add one.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {groups.map((group) => {
            const batch = batches.find((b) => b.id === group.batchId);
            const teacher = teachers.find((t) => t.id === group.teacherId);
            return (
              <Card key={group.id}>
                <CardHeader
                  title={group.name}
                  subtitle={`Platform-wide · ${group.displaySchedule}`}
                  action={
                    <a
                      href={group.zoomMeetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Zoom Room</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  }
                />
                <div className="mt-3 space-y-1 text-xs text-[#737B75]">
                  <p>Day: <span className="text-[#525D56]">{group.dayOfWeek}</span> · Time (UTC): <span className="text-[#525D56]">{group.timeUtc}</span></p>
                  <p>Timezone: <span className="text-[#525D56]">{group.timeZone}</span>{teacher ? ` · Teacher: ${teacher.fullName}` : ''}</p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <Button size="sm" onClick={() => openScheduleSession(group)}>
                    <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Start Session & Join Zoom</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEditGroup(group)}>
                    Edit Group
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Sessions list */}
      <Card>
        <CardHeader
          title="All Scheduled & Completed Recital Sessions"
          subtitle="Zoom URLs entered here appear directly on assigned students' recital dashboards"
        />
        <div className="mt-4 divide-y divide-[#E7E9E3]">
          {sessions.length === 0 && (
            <p className="py-3 text-sm text-[#737B75]">No sessions scheduled yet.</p>
          )}
          {sessions.map((session) => {
            const group = groups.find((g) => g.id === session.groupId);
            const batch = batches.find((b) => b.id === session.batchId);
            const isSaved = attendanceSavedSessionIds.has(session.id);
            return (
              <div
                key={session.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono-tabular text-[#737B75]">
                    {session.date} · {session.timeLabel} · {batch?.code ?? ''}
                  </p>
                  <p className="text-sm font-semibold text-[#202923]">{group?.name ?? 'Recital Circle'}</p>
                  <p className="text-sm text-[#525D56]">Scope: {session.revisionMaterial}</p>
                  {session.instructions && (
                    <p className="text-xs text-[#737B75]">Instructions: {session.instructions}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isSaved && <StatusBadge status="recorded" />}
                  <a
                    href={session.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2]"
                  >
                    <span>Join Zoom</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <Button variant="outline" size="sm" onClick={() => openAttendModal(session)}>
                    Attendance Report
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Create / Edit Group modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? `Edit Group — ${editingGroup.name}` : 'Create Recital Group'}
        description={editingGroup
          ? 'Update the group name, schedule, Zoom link, batch, teacher, and timezone.'
          : 'Set up a new recital circle with its weekly Zoom schedule.'}
        size="lg"
      >
        <form onSubmit={(e) => void handleGroupSave(e)} className="space-y-4">
          {groupFormError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{groupFormError}</span>
            </div>
          )}

          {/* Row 1: name + timezone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Group Name" htmlFor="grp-name" required>
              <Input id="grp-name" value={groupForm.name} onChange={setField('name')} placeholder="e.g. Group 1" />
            </FieldWrapper>
            <FieldWrapper label="Timezone" htmlFor="grp-tz" required>
              <Select id="grp-tz" value={groupForm.timeZone} onChange={setField('timeZone')}>
                {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </Select>
            </FieldWrapper>
          </div>

          {/* Row 2: teacher only */}
          <FieldWrapper label="Teacher / Ustadha (optional)" htmlFor="grp-teacher">
            <Select id="grp-teacher" value={groupForm.teacherId} onChange={setField('teacherId')}>
              <option value="">No teacher assigned yet</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </Select>
          </FieldWrapper>

          {/* Row 3: day + time UTC */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Day of Week" htmlFor="grp-day" required>
              <Select id="grp-day" value={groupForm.dayOfWeek} onChange={setField('dayOfWeek')}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Time (UTC 24h, e.g. 15:30)" htmlFor="grp-time" required>
              <Input id="grp-time" value={groupForm.timeUtc} onChange={setField('timeUtc')} placeholder="15:30" />
            </FieldWrapper>
          </div>

          {/* Row 4: display schedule (full human label) */}
          <FieldWrapper
            label="Display Schedule (shown to students)"
            htmlFor="grp-display"
            required
          >
            <Input
              id="grp-display"
              value={groupForm.displaySchedule}
              onChange={setField('displaySchedule')}
              placeholder="Saturday 8:30pm Pakistan time"
            />
          </FieldWrapper>

          {/* Row 5: zoom link */}
          <FieldWrapper label="Zoom Meeting URL" htmlFor="grp-zoom" required>
            <Input
              id="grp-zoom"
              type="url"
              value={groupForm.zoomMeetingLink}
              onChange={setField('zoomMeetingLink')}
              placeholder="https://us06web.zoom.us/j/..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setGroupModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={groupSaving}>
              {groupSaving ? 'Saving…' : editingGroup ? 'Save Changes' : 'Create Group'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Session modal */}
      <Modal
        open={Boolean(scheduleGroup)}
        onClose={() => setScheduleGroup(null)}
        title={`Start Session — ${scheduleGroup?.name ?? ''}`}
        description="Create a dated session for this group, then record attendance."
        size="lg"
      >
        <form onSubmit={(e) => void handleScheduleSession(e)} className="space-y-4">
          {schedError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{schedError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="ss-batch" required>
              <Select id="ss-batch" value={schedBatchId} onChange={(e) => setSchedBatchId(e.target.value)}>
                <option value="">Select batch…</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Date" htmlFor="ss-date" required>
              <Input id="ss-date" type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} />
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Time Label (displayed to students)" htmlFor="ss-time" required>
              <Input id="ss-time" value={schedTimeLabel} onChange={(e) => setSchedTimeLabel(e.target.value)} placeholder="e.g. 8:30pm PKT" />
            </FieldWrapper>
            <FieldWrapper label="Zoom Link" htmlFor="ss-zoom" required>
              <Input id="ss-zoom" type="url" value={schedZoom} onChange={(e) => setSchedZoom(e.target.value)} placeholder="https://zoom.us/j/..." />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Revision Scope (what students recite)" htmlFor="ss-rev" required>
            <Input id="ss-rev" value={schedRevision} onChange={(e) => setSchedRevision(e.target.value)} placeholder="e.g. Al-Bayquniyyah lines 1–10" />
          </FieldWrapper>
          <FieldWrapper label="Instructions for students (optional)" htmlFor="ss-instr">
            <Input id="ss-instr" value={schedInstructions} onChange={(e) => setSchedInstructions(e.target.value)} placeholder="e.g. Mute on entry, raise hand to recite" />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setScheduleGroup(null)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={schedSaving}>
              {schedSaving ? 'Creating…' : 'Create Session & Join Zoom'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Attendance report modal */}
      <Modal
        open={Boolean(attendSession)}
        onClose={() => setAttendSession(null)}
        title={`Live Attendance — ${groups.find(g => g.id === attendSession?.groupId)?.name ?? ''}`}
        description={attendSession?.revisionMaterial}
        size="lg"
      >
        {attendSession && (() => {
          const sessionStudents = allStudents.filter((s) => s.recitalGroupId === attendSession.groupId);
          const savedCount = Array.from(attendanceEntries.values()).filter(e => e.savedAt).length;
          const participatedCount = Array.from(attendanceEntries.values()).filter(e => e.participated).length;

          return (
            <form onSubmit={(e) => void handleSaveAttendance(e)} className="space-y-4">
              {/* Instruction banner */}
              <div className="flex items-start gap-3 bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
                <Video className="w-4 h-4 text-[#1E6B4B] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#173D35]">Zoom is open in another tab / the Zoom app</p>
                  <p className="text-xs text-[#525D56]">Tap a student's name as they recite — each mark saves instantly. You can switch to Zoom and back freely. Tap "Done" when finished.</p>
                </div>
              </div>

              {/* Live counter */}
              <div className="flex items-center justify-between text-xs text-[#737B75] px-1">
                <span>{attendanceEntries.size} students · <span className="text-[#1E6B4B] font-medium">{participatedCount} participated</span></span>
                <span>{savedCount}/{attendanceEntries.size} auto-saved</span>
              </div>

              {attendError && (
                <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{attendError}</span>
                </div>
              )}

              {/* Walk-ins */}
              {(() => {
                const listedIds = new Set(attendanceEntries.keys());
                const walkIns = allStudents.filter(
                  (s) => s.batchId === attendSession.batchId && !listedIds.has(s.id)
                );
                if (walkIns.length === 0) return null;
                return (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[#737B75] px-1">Walk-ins (from same batch, different group):</p>
                    <div className="flex flex-wrap gap-2">
                      {walkIns.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            const newEntry: AttendanceEntry = {
                              studentId: s.id, participated: false, recitedFullMatn: false,
                              oralExamMark: '', teacherNotes: '', savedAt: null, saving: false,
                            };
                            setAttendanceEntries((prev) => new Map(prev).set(s.id, newEntry));
                          }}
                          className="px-3 py-1.5 text-xs rounded-full border border-[#D4D8CE] bg-[#FAF8F2] text-[#525D56] hover:bg-[#EFF7F3] hover:border-[#1E6B4B] transition-colors"
                        >
                          + {s.fullName}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {attendanceEntries.size === 0 ? (
                <div className="py-6 text-center space-y-1">
                  <p className="text-sm text-[#737B75]">No students assigned to this group yet.</p>
                  <p className="text-xs text-[#737B75]">Students are auto-assigned when their application is approved. Use the walk-in buttons above if needed.</p>
                </div>
              ) : (
                /* Student list — large tap targets for mobile */
                <div className="divide-y divide-[#E7E9E3] -mx-1">
                  {Array.from(attendanceEntries.values()).map((entry) => {
                    const s = allStudents.find((st) => st.id === entry.studentId);
                    if (!s) return null;
                    const isWalkIn = s.recitalGroupId !== attendSession.groupId;

                    return (
                      <div key={s.id} className="px-1 py-3 space-y-2.5">
                        {/* Row 1: name + status indicator + participated/absent buttons */}
                        <div className="flex items-center gap-2">
                          {/* Auto-save status dot */}
                          <span
                            title={entry.saving ? 'Saving…' : entry.savedAt ? 'Saved' : 'Not yet saved'}
                            className={`shrink-0 w-2.5 h-2.5 rounded-full border ${
                              entry.saving
                                ? 'bg-[#FDF8F0] border-[#ECD5B4] animate-pulse'
                                : entry.savedAt
                                ? 'bg-[#1E6B4B] border-[#1E6B4B]'
                                : 'bg-[#F0F0EC] border-[#D4D8CE]'
                            }`}
                          />
                          <span className="flex-1 text-sm font-semibold text-[#202923] truncate">
                            {s.fullName}
                            {isWalkIn && <span className="ml-1.5 text-[10px] font-medium text-[#B4690E] bg-[#FDF8F0] border border-[#ECD5B4] px-1.5 py-0.5 rounded-full">walk-in</span>}
                          </span>
                          {/* Big tap targets */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={entry.saving}
                              onClick={() => updateEntry(s.id, 'participated', true)}
                              className={`min-w-[88px] py-2.5 rounded-xl text-sm font-semibold transition-colors active:scale-95 ${
                                entry.participated
                                  ? 'bg-[#1E6B4B] text-white shadow-sm'
                                  : 'bg-[#F0F0EC] text-[#525D56] hover:bg-[#E0EDE7]'
                              }`}
                            >
                              ✓ Recited
                            </button>
                            <button
                              type="button"
                              disabled={entry.saving}
                              onClick={() => updateEntry(s.id, 'participated', false)}
                              className={`min-w-[72px] py-2.5 rounded-xl text-sm font-semibold transition-colors active:scale-95 ${
                                !entry.participated
                                  ? 'bg-[#B42318] text-white shadow-sm'
                                  : 'bg-[#F0F0EC] text-[#525D56] hover:bg-[#FDECEA]'
                              }`}
                            >
                              Absent
                            </button>
                          </div>
                        </div>

                        {/* Row 2: extra detail only when participated (collapsed by default) */}
                        {entry.participated && (
                          <div className="ml-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <label className="col-span-2 sm:col-span-1 flex items-center gap-2 text-xs text-[#525D56] cursor-pointer select-none py-1">
                              <input
                                type="checkbox"
                                checked={entry.recitedFullMatn}
                                onChange={(e) => updateEntry(s.id, 'recitedFullMatn', e.target.checked)}
                                className="w-4 h-4 rounded accent-[#173D35]"
                              />
                              Full matn recited
                            </label>
                            <FieldWrapper label="Oral mark (0–10)" htmlFor={`oral-${s.id}`}>
                              <Input
                                id={`oral-${s.id}`}
                                type="number" min="0" max="10" step="0.5"
                                value={entry.oralExamMark}
                                onChange={(e) => updateEntry(s.id, 'oralExamMark', e.target.value)}
                                placeholder="—"
                              />
                            </FieldWrapper>
                            <FieldWrapper label="Notes" htmlFor={`notes-${s.id}`}>
                              <Input
                                id={`notes-${s.id}`}
                                value={entry.teacherNotes}
                                onChange={(e) => updateEntry(s.id, 'teacherNotes', e.target.value)}
                                placeholder="Optional"
                              />
                            </FieldWrapper>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-[#E7E9E3]">
                <span className="text-xs text-[#737B75]">
                  {savedCount < attendanceEntries.size
                    ? `${attendanceEntries.size - savedCount} unsaved — tap Done to finalise`
                    : '✓ All marks auto-saved'}
                </span>
                <div className="flex items-center gap-2.5">
                  <Button type="button" variant="outline" size="sm" onClick={() => setAttendSession(null)}>
                    Close
                  </Button>
                  <Button type="submit" size="sm" disabled={attendSubmitting || attendanceEntries.size === 0}>
                    {attendSubmitting ? 'Saving…' : 'Done'}
                  </Button>
                </div>
              </div>
            </form>
          );
        })()}
      </Modal>
    </div>
  );
}

// ── Mock page (preserved verbatim) ──────────────────────────────────────────

function MockAdminRecitalsPage() {
  const {
    batches,
    teachers,
    students,
    recitalGroups,
    recitalSessions,
    createRecitalGroupMock,
    createRecitalSessionMock,
    updateRecitalSessionMock,
  } = useSabeel();

  const [notice, setNotice] = useState<string | null>(null);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [markSession, setMarkSession] = useState<RecitalSession | null>(null);

  // Create Group State
  const [gBatchId, setGBatchId] = useState(batches[0]?.id ?? 'batch-08');
  const [gName, setGName] = useState('');
  const [gTeacherId, setGTeacherId] = useState(teachers[0]?.id ?? '');
  const [gDay, setGDay] = useState('Sunday');
  const [gTimeUtc, setGTimeUtc] = useState('16:00 UTC');
  const [gDisplay, setGDisplay] = useState('Sundays · 9:00 PM PKT');
  const [gTimeZone, setGTimeZone] = useState('Asia/Karachi (PKT)');
  const [gZoom, setGZoom] = useState('');
  const [gError, setGError] = useState<string | null>(null);

  // Create Session State
  const [sGroupId, setSGroupId] = useState(recitalGroups[0]?.id ?? '');
  const [sDate, setSDate] = useState('2026-12-13');
  const [sTimeLabel, setSTimeLabel] = useState('21:00 PKT');
  const [sRevision, setSRevision] = useState('');
  const [sZoom, setSZoom] = useState(recitalGroups[0]?.zoomMeetingLink ?? '');
  const [sInstructions, setSInstructions] = useState(
    'Join 10 minutes early with microphone tested and Arabic text ready.'
  );
  const [sError, setSError] = useState<string | null>(null);

  // Mark Attendance & Recital Marks State
  const [mStatus, setMStatus] = useState<RecitalParticipationStatus>('attended');
  const [mMarks, setMMarks] = useState('2.5');
  const [mNotes, setMNotes] = useState('');

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim() || !gZoom.trim()) {
      setGError('Please enter a recital group name and valid Zoom link.');
      return;
    }
    createRecitalGroupMock({
      batchId: gBatchId,
      name: gName.trim(),
      teacherId: gTeacherId,
      dayOfWeek: gDay,
      timeUtc: gTimeUtc,
      displaySchedule: gDisplay,
      timeZone: gTimeZone,
      zoomMeetingLink: gZoom.trim(),
    });
    setNotice(`Created recital group "${gName.trim()}".`);
    setGName('');
    setGZoom('');
    setGroupModalOpen(false);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sDate || !sTimeLabel.trim() || !sRevision.trim() || !sZoom.trim()) {
      setSError('Please provide date, time label, revision scope, and the Zoom meeting URL.');
      return;
    }
    createRecitalSessionMock({
      groupId: sGroupId,
      date: sDate,
      timeLabel: sTimeLabel.trim(),
      revisionMaterial: sRevision.trim(),
      zoomLink: sZoom.trim(),
      instructions: sInstructions.trim() || undefined,
      maxRecitalMarks: 2.5,
    });
    setNotice(`Scheduled live recital session on ${sDate}.`);
    setSRevision('');
    setSessionModalOpen(false);
  };

  const openMarkModal = (session: RecitalSession) => {
    setMarkSession(session);
    setMStatus(session.participationStatus);
    setMMarks(String(session.recitalMarksAwarded ?? session.maxRecitalMarks ?? 2.5));
    setMNotes(session.notes ?? '');
  };

  const handleSaveMark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!markSession) return;
    updateRecitalSessionMock({
      sessionId: markSession.id,
      participationStatus: mStatus,
      recitalMarksAwarded: mStatus === 'attended' ? Number(mMarks) || 0 : 0,
      notes: mNotes.trim() || undefined,
    });
    setNotice(`Updated attendance & marks for recital on ${markSession.date}.`);
    setMarkSession(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Live Circles &amp; Zoom Rooms · {recitalGroups.length} Recital Groups
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Recital Groups &amp; Live Zoom Schedule
          </h1>
          <p className="text-sm text-[#525D56]">
            Create batch recital circles, enter existing Zoom meeting URLs and instructions, and
            record attendance and session marks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setGError(null);
              setGroupModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Create Recital Group</span>
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setSError(null);
              setSGroupId(recitalGroups[0]?.id ?? '');
              setSZoom(recitalGroups[0]?.zoomMeetingLink ?? '');
              setSessionModalOpen(true);
            }}
          >
            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Schedule Session</span>
          </Button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {recitalGroups.map((group) => {
          const batch = batches.find((b) => b.id === group.batchId);
          const teacher = teachers.find((t) => t.id === group.teacherId);
          const groupStudents = students.filter((s) => group.studentIds.includes(s.id));

          return (
            <Card key={group.id}>
              <CardHeader
                title={group.name}
                subtitle={`${batch?.code ?? ''} · ${group.displaySchedule} · ${teacher?.fullName ?? ''}`}
                action={
                  <a
                    href={group.zoomMeetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Zoom Room</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                }
              />
              <div className="mt-4 flex items-center justify-between text-xs text-[#737B75]">
                <span>Time Zone: {group.timeZone}</span>
                <span className="inline-flex items-center gap-1 font-mono-tabular text-[#202923]">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  {groupStudents.length} assigned students
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="All Scheduled & Completed Recital Sessions"
          subtitle="Zoom URLs entered here appear directly on assigned students' recital dashboards"
        />
        <div className="mt-4 divide-y divide-[#E7E9E3]">
          {recitalSessions.map((session) => {
            const group = recitalGroups.find((g) => g.id === session.groupId);
            const batch = batches.find((b) => b.id === session.batchId);

            return (
              <div
                key={session.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono-tabular text-[#737B75]">
                    {session.date} · {session.timeLabel} · {batch?.code ?? ''}
                  </p>
                  <p className="text-sm font-semibold text-[#202923]">
                    {group?.name ?? 'Recital Circle'}
                  </p>
                  <p className="text-sm text-[#525D56]">Scope: {session.revisionMaterial}</p>
                  {session.instructions && (
                    <p className="text-xs text-[#737B75]">Instructions: {session.instructions}</p>
                  )}
                  {session.recitalMarksAwarded !== undefined && (
                    <p className="text-xs font-mono-tabular font-medium text-[#173D35]">
                      Recital Score: {session.recitalMarksAwarded} / {session.maxRecitalMarks ?? 2.5}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <StatusBadge status={session.participationStatus} />
                  <a
                    href={session.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2]"
                  >
                    <span>Join Zoom</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <Button variant="outline" size="sm" onClick={() => openMarkModal(session)}>
                    Attendance &amp; Marks
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="Create Recital Group"
        description="Define a weekly recital circle with its assigned batch, teacher, and permanent Zoom URL."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          {gError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{gError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Batch" htmlFor="rg-batch" required>
              <Select id="rg-batch" value={gBatchId} onChange={(e) => setGBatchId(e.target.value)}>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Supervising Teacher" htmlFor="rg-teacher" required>
              <Select
                id="rg-teacher"
                value={gTeacherId}
                onChange={(e) => setGTeacherId(e.target.value)}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </Select>
            </FieldWrapper>
          </div>

          <FieldWrapper label="Recital Group Name" htmlFor="rg-name" required>
            <Input
              id="rg-name"
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="e.g., Batch 08 — Group 2 (Monday 3:00 PM PKT)"
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FieldWrapper label="Day of Week" htmlFor="rg-day">
              <Input id="rg-day" value={gDay} onChange={(e) => setGDay(e.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="Display Schedule" htmlFor="rg-disp">
              <Input id="rg-disp" value={gDisplay} onChange={(e) => setGDisplay(e.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="Time Zone" htmlFor="rg-tz">
              <Input id="rg-tz" value={gTimeZone} onChange={(e) => setGTimeZone(e.target.value)} />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Zoom Meeting URL (Existing Room)" htmlFor="rg-zoom" required>
            <Input
              id="rg-zoom"
              type="url"
              value={gZoom}
              onChange={(e) => setGZoom(e.target.value)}
              placeholder="https://zoom.us/j/..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setGroupModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Create Recital Group
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title="Schedule Recital Session"
        description="Enter an existing Zoom URL and session instructions for students."
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          {sError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{sError}</span>
            </div>
          )}

          <FieldWrapper label="Recital Group" htmlFor="rs-group" required>
            <Select
              id="rs-group"
              value={sGroupId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSGroupId(nextId);
                const grp = recitalGroups.find((g) => g.id === nextId);
                if (grp) setSZoom(grp.zoomMeetingLink);
              }}
            >
              {recitalGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Session Date" htmlFor="rs-date" required>
              <Input
                id="rs-date"
                type="date"
                value={sDate}
                onChange={(e) => setSDate(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Time Label" htmlFor="rs-time" required>
              <Input
                id="rs-time"
                value={sTimeLabel}
                onChange={(e) => setSTimeLabel(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Revision Scope" htmlFor="rs-rev" required>
            <Input
              id="rs-rev"
              value={sRevision}
              onChange={(e) => setSRevision(e.target.value)}
              placeholder="e.g., Thalaathatul Usool — Foundations 1–2"
            />
          </FieldWrapper>

          <FieldWrapper label="Zoom Meeting Link" htmlFor="rs-zoom" required>
            <Input
              id="rs-zoom"
              type="url"
              value={sZoom}
              onChange={(e) => setSZoom(e.target.value)}
              placeholder="https://zoom.us/j/..."
            />
          </FieldWrapper>

          <FieldWrapper label="Student Instructions" htmlFor="rs-inst">
            <Input
              id="rs-inst"
              value={sInstructions}
              onChange={(e) => setSInstructions(e.target.value)}
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setSessionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Publish Session
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(markSession)}
        onClose={() => setMarkSession(null)}
        title="Record Recital Attendance & Marks"
        description={markSession ? `${markSession.date} · ${markSession.revisionMaterial}` : undefined}
      >
        <form onSubmit={handleSaveMark} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Participation Status" htmlFor="rm-status" required>
              <Select
                id="rm-status"
                value={mStatus}
                onChange={(e) => setMStatus(e.target.value as RecitalParticipationStatus)}
              >
                <option value="scheduled">Scheduled</option>
                <option value="attended">Attended</option>
                <option value="excused">Excused</option>
                <option value="absent">Absent</option>
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Session Marks Awarded" htmlFor="rm-marks">
              <Input
                id="rm-marks"
                type="number"
                step="0.5"
                min={0}
                max={markSession?.maxRecitalMarks ?? 5}
                value={mMarks}
                onChange={(e) => setMMarks(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Session Note" htmlFor="rm-notes">
            <Input
              id="rm-notes"
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              placeholder="Optional attendance or tajwid feedback..."
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button variant="outline" size="sm" onClick={() => setMarkSession(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Attendance &amp; Marks
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminRecitalsPage() {
  if (!isMock) return <RealAdminRecitalsPage />;
  return <MockAdminRecitalsPage />;
}
