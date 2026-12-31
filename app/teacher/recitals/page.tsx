'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Users,
  Video,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherRecitalGroups } from '@/hooks/teacher/useTeacherRecitalGroups';
import { useTeacherRecitalSessions } from '@/hooks/teacher/useTeacherRecitalSessions';
import { useTeacherBatches } from '@/hooks/teacher/useTeacherBatches';
import { useTeacherStudents } from '@/hooks/teacher/useTeacherStudents';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiRecitalSessionRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode inner component ────────────────────────────────────────────────
function RealRecitalsPage() {
  const queryClient = useQueryClient();
  const groupsQuery = useTeacherRecitalGroups();
  const sessionsQuery = useTeacherRecitalSessions();
  const batchesQuery = useTeacherBatches();
  const studentsQuery = useTeacherStudents(undefined, { enabled: true });

  const [modalOpen, setModalOpen] = useState(false);
  const [groupId, setGroupId] = useState<string>('');
  const [date, setDate] = useState('');
  const [timeLabel, setTimeLabel] = useState('');
  const [revisionMaterial, setRevisionMaterial] = useState('');
  const [zoomLink, setZoomLink] = useState('');
  const [instructions, setInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Attendance modal state
  const [attendSession, setAttendSession] = useState<ApiRecitalSessionRow | null>(null);
  const [attended, setAttended] = useState<Set<string>>(new Set());
  const [teacherNotes, setTeacherNotes] = useState<Record<string, string>>({});
  const [attendSubmitting, setAttendSubmitting] = useState(false);
  const [attendError, setAttendError] = useState<string | null>(null);
  const [attendanceSavedSessionIds, setAttendanceSavedSessionIds] = useState<Set<string>>(new Set());

  const groups = groupsQuery.data ?? [];
  const sessions = sessionsQuery.data ?? [];
  const batches = batchesQuery.data ?? [];
  const allStudents = studentsQuery.data ?? [];

  const handleGroupChange = (nextGroupId: string) => {
    setGroupId(nextGroupId);
    const group = groups.find((g) => g.id === nextGroupId);
    if (group) {
      setZoomLink(group.zoomMeetingLink);
      setTimeLabel(group.displaySchedule.split('·')[1]?.trim() ?? group.timeUtc);
    }
  };

  const openModal = () => {
    const firstGroup = groups[0];
    if (firstGroup) {
      setGroupId(firstGroup.id);
      setZoomLink(firstGroup.zoomMeetingLink);
      setTimeLabel(firstGroup.displaySchedule.split('·')[1]?.trim() ?? firstGroup.timeUtc);
    }
    setDate('');
    setRevisionMaterial('');
    setInstructions('Join 10 minutes prior with your camera/microphone checked and Mutoon text ready.');
    setFormError(null);
    setModalOpen(true);
  };

  const openAttendModal = (session: ApiRecitalSessionRow) => {
    setAttendSession(session);
    setAttended(new Set());
    setTeacherNotes({});
    setAttendError(null);
  };

  const toggleAttend = (studentId: string) => {
    setAttended((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !timeLabel.trim() || !revisionMaterial.trim() || !zoomLink.trim()) {
      setFormError('Please fill in the session date, time label, revision material, and Zoom link.');
      return;
    }
    const selectedGroup = groups.find((g) => g.id === groupId);
    if (!selectedGroup) { setFormError('Please select a recital group.'); return; }

    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/teacher/recital-sessions', {
        method: 'POST',
        body: {
          groupId,
          batchId: selectedGroup.batchId,
          date: date.trim(),
          timeLabel: timeLabel.trim(),
          revisionMaterial: revisionMaterial.trim(),
          zoomLink: zoomLink.trim(),
          instructions: instructions.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ['teacher'] });
      setCreatedNotice(`Recital session scheduled for ${selectedGroup.name} on ${date.trim()}.`);
      setRevisionMaterial('');
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to schedule recital session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attendSession) return;
    setAttendSubmitting(true);
    setAttendError(null);
    const sessionStudents = allStudents.filter(
      (s) => s.recitalGroupId === attendSession.groupId,
    );
    const entries = sessionStudents.map((s) => ({
      studentId: s.id,
      participated: attended.has(s.id),
      teacherNotes: teacherNotes[s.id]?.trim() || undefined,
    }));
    try {
      await apiFetch(`/api/teacher/recital-sessions/${attendSession.id}/attendance`, {
        method: 'POST',
        body: { entries },
      });
      setAttendanceSavedSessionIds((prev) => new Set(prev).add(attendSession.id));
      setCreatedNotice(`Attendance recorded for session on ${attendSession.date}.`);
      setAttendSession(null);
    } catch (err: unknown) {
      setAttendError(err instanceof Error ? err.message : 'Failed to save attendance.');
    } finally {
      setAttendSubmitting(false);
    }
  };

  if (groupsQuery.isLoading || sessionsQuery.isLoading || batchesQuery.isLoading) {
    return <QuerySkeleton text="Loading recital sessions…" />;
  }
  if (groupsQuery.error) {
    return <QueryError error={groupsQuery.error} onRetry={() => { void groupsQuery.refetch(); }} />;
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Live Circles · {groups.length} Assigned Recital Groups</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Group Recital Management</h1>
          <p className="text-sm text-[#525D56]">Coordinate weekly live Zoom recitation circles, assign revision portions, and publish meeting links.</p>
        </div>
        <Button onClick={openModal}><CalendarPlus className="w-4 h-4" /><span>Schedule Recital Session</span></Button>
      </div>

      {createdNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{createdNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {groups.map((group) => {
          const batch = batches.find((b) => b.id === group.batchId);
          return (
            <Card key={group.id}>
              <CardHeader
                title={group.name}
                subtitle={`${batch?.code ?? ''} · ${group.displaySchedule}`}
                action={
                  <a
                    href={group.zoomMeetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312B] transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Launch Zoom</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                }
              />
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between text-xs text-[#737B75]">
                  <span>Time Zone: {group.timeZone}</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-[#202923]">
                    <Users className="w-3.5 h-3.5 text-[#737B75]" aria-hidden="true" />
                    {group.teacherId ? 'Has assigned teacher' : 'No teacher assigned'}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Scheduled & Past Recital Sessions"
          subtitle="Live updates immediately appear in students' Weekly Group Recitals schedule"
        />
        <div className="mt-4 divide-y divide-[#E7E9E3]">
          {sessions.length === 0 ? (
            <p className="py-4 text-sm text-[#737B75]">No recital sessions scheduled yet.</p>
          ) : sessions.map((session) => {
            const group = groups.find((g) => g.id === session.groupId);
            const batch = batches.find((b) => b.id === session.batchId);
            const isSaved = attendanceSavedSessionIds.has(session.id);
            return (
              <div key={session.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular font-medium text-[#202923]">{session.date}</span>
                    <span>·</span>
                    <span>{session.timeLabel}</span>
                    <span>·</span>
                    <span>{batch?.code}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">{group?.name ?? 'Recital Circle'}</p>
                  <p className="text-sm text-[#525D56]">Revision Scope: {session.revisionMaterial}</p>
                  {session.instructions && (
                    <p className="text-xs text-[#525D56]">Instructions: {session.instructions}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isSaved && <StatusBadge status="recorded" />}
                  <a
                    href={session.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors"
                  >
                    <span>Zoom Room</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <Button variant="outline" size="sm" onClick={() => openAttendModal(session)}>
                    Mark Attendance
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Schedule session modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Weekly Recital Session"
        description="Publish a new Zoom recital session and revision scope for one of your recital circles."
      >
        <form onSubmit={(e) => { void handleScheduleSession(e); }} className="space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          <FieldWrapper label="Recital Group" htmlFor="rec-group" required>
            <Select id="rec-group" value={groupId} onChange={(e) => handleGroupChange(e.target.value)}>
              {groups.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}
            </Select>
          </FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Session Date" htmlFor="rec-date" required>
              <Input id="rec-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="Time Label" htmlFor="rec-time" required>
              <Input id="rec-time" value={timeLabel} onChange={(e) => setTimeLabel(e.target.value)} placeholder="19:00 AST (16:00 GMT)" />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Revision Material Scope" htmlFor="rec-material" required>
            <Input id="rec-material" value={revisionMaterial} onChange={(e) => setRevisionMaterial(e.target.value)} placeholder="e.g., Al-Arba'een Hadith 1–20 + Al-Usool Review" />
          </FieldWrapper>
          <FieldWrapper label="Zoom Meeting URL" htmlFor="rec-zoom" required>
            <Input id="rec-zoom" type="url" value={zoomLink} onChange={(e) => setZoomLink(e.target.value)} placeholder="https://zoom.us/j/..." />
          </FieldWrapper>
          <FieldWrapper label="Session Instructions (Optional)" htmlFor="rec-inst">
            <Input id="rec-inst" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Preparation guidelines for students..." />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>{submitting ? 'Scheduling…' : 'Publish Recital Session'}</Button>
          </div>
        </form>
      </Modal>

      {/* Attendance modal */}
      <Modal
        open={Boolean(attendSession)}
        onClose={() => setAttendSession(null)}
        title={`Mark Attendance — ${attendSession?.date ?? ''}`}
        description={attendSession ? `${attendSession.revisionMaterial}` : undefined}
      >
        {attendSession && (() => {
          const sessionStudents = allStudents.filter(
            (s) => s.recitalGroupId === attendSession.groupId,
          );
          return (
            <form onSubmit={(e) => { void handleSaveAttendance(e); }} className="space-y-4">
              {attendError && (
                <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{attendError}</span>
                </div>
              )}
              {sessionStudents.length === 0 ? (
                <p className="text-sm text-[#737B75]">No students assigned to this recital group.</p>
              ) : (
                <div className="divide-y divide-[#E7E9E3]">
                  {sessionStudents.map((s) => (
                    <div key={s.id} className="py-3 first:pt-0 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-[#202923]">{s.fullName}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => { if (!attended.has(s.id)) toggleAttend(s.id); }}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                              attended.has(s.id)
                                ? 'bg-[#1E6B4B] text-white'
                                : 'bg-[#F0F0EC] text-[#525D56] hover:bg-[#E0EDE7]'
                            }`}
                          >
                            Participated
                          </button>
                          <button
                            type="button"
                            onClick={() => { if (attended.has(s.id)) toggleAttend(s.id); }}
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                              !attended.has(s.id)
                                ? 'bg-[#B42318] text-white'
                                : 'bg-[#F0F0EC] text-[#525D56] hover:bg-[#FDECEA]'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                      <Input
                        value={teacherNotes[s.id] ?? ''}
                        onChange={(e) =>
                          setTeacherNotes((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                        placeholder="Optional note (tajwid feedback, etc.)"
                        className="text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
                <Button type="button" variant="outline" size="sm" onClick={() => setAttendSession(null)}>Cancel</Button>
                <Button type="submit" size="sm" disabled={attendSubmitting || sessionStudents.length === 0}>
                  {attendSubmitting ? 'Saving…' : 'Save Attendance'}
                </Button>
              </div>
            </form>
          );
        })()}
      </Modal>
    </div>
  );
}

export default function TeacherRecitalsPage() {
  if (!isMock) return <RealRecitalsPage />;
  return <MockRecitalsPage />;
}
// ── Mock-mode page ────────────────────────────────────────────────────────────
function MockRecitalsPage() {
  const {
    activeTeacher,
    batches,
    students,
    recitalGroups,
    recitalSessions,
    createRecitalSessionMock,
  } = useSabeel();

  const teacherGroups = useMemo(
    () => recitalGroups.filter((g) => g.teacherId === activeTeacher.id || activeTeacher.assignedBatchIds.includes(g.batchId)),
    [recitalGroups, activeTeacher.id, activeTeacher.assignedBatchIds]
  );
  const teacherSessions = useMemo(
    () => recitalSessions.filter((s) => activeTeacher.assignedBatchIds.includes(s.batchId)),
    [recitalSessions, activeTeacher.assignedBatchIds]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [groupId, setGroupId] = useState<string>(teacherGroups[0]?.id ?? 'rg-b03-a');
  const [date, setDate] = useState('2026-12-12');
  const [timeLabel, setTimeLabel] = useState('19:00 AST (16:00 GMT)');
  const [revisionMaterial, setRevisionMaterial] = useState('');
  const [zoomLink, setZoomLink] = useState(teacherGroups[0]?.zoomMeetingLink ?? 'https://zoom.us/j/94201847210');
  const [instructions, setInstructions] = useState('Join 10 minutes prior with your camera/microphone checked and Mutoon text ready.');
  const [formError, setFormError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);

  const handleGroupChange = (nextGroupId: string) => {
    setGroupId(nextGroupId);
    const group = teacherGroups.find((g) => g.id === nextGroupId);
    if (group) {
      setZoomLink(group.zoomMeetingLink);
      setTimeLabel(group.displaySchedule.split('·')[1]?.trim() ?? group.timeUtc);
    }
  };

  const handleScheduleSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date.trim() || !timeLabel.trim() || !revisionMaterial.trim() || !zoomLink.trim()) {
      setFormError('Please fill in the session date, time label, revision material, and Zoom link.');
      return;
    }
    createRecitalSessionMock({ groupId, date: date.trim(), timeLabel: timeLabel.trim(), revisionMaterial: revisionMaterial.trim(), zoomLink: zoomLink.trim(), instructions: instructions.trim() || undefined, maxRecitalMarks: 2.5 });
    const grp = teacherGroups.find((g) => g.id === groupId);
    setCreatedNotice(`Recital session scheduled for ${grp?.name ?? 'group'} on ${date.trim()}.`);
    setRevisionMaterial('');
    setFormError(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Live Circles · {teacherGroups.length} Assigned Recital Groups</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Weekly Group Recital Management</h1>
          <p className="text-sm text-[#525D56]">Coordinate weekly live Zoom recitation circles, assign revision portions, and publish meeting links across your cohorts.</p>
        </div>
        <Button onClick={() => { setFormError(null); setModalOpen(true); }}><CalendarPlus className="w-4 h-4" /><span>Schedule Recital Session</span></Button>
      </div>

      {createdNotice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{createdNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {teacherGroups.map((group) => {
          const batch = batches.find((b) => b.id === group.batchId);
          const groupStudents = students.filter((st) => group.studentIds.includes(st.id));
          return (
            <Card key={group.id}>
              <CardHeader
                title={group.name}
                subtitle={`${batch?.code ?? ''} · ${group.displaySchedule}`}
                action={
                  <a href={group.zoomMeetingLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312B] transition-colors">
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Launch Zoom</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                }
              />
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between text-xs text-[#737B75]">
                  <span>Time Zone: {group.timeZone}</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-[#202923]">
                    <Users className="w-3.5 h-3.5 text-[#737B75]" aria-hidden="true" />
                    {groupStudents.length} tracked students
                  </span>
                </div>
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-3.5 space-y-1.5">
                  <p className="text-xs font-medium text-[#737B75]">Assigned Group Roster</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {groupStudents.map((st) => (<span key={st.id} className="text-xs text-[#202923] font-medium">{st.fullName}</span>))}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader title="Scheduled & Past Recital Sessions" subtitle="Live updates immediately appear in students' Weekly Group Recitals schedule" />
        <div className="mt-4 divide-y divide-[#E7E9E3]">
          {teacherSessions.map((session) => {
            const group = recitalGroups.find((g) => g.id === session.groupId);
            const batch = batches.find((b) => b.id === session.batchId);
            return (
              <div key={session.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular font-medium text-[#202923]">{session.date}</span>
                    <span>·</span>
                    <span>{session.timeLabel}</span>
                    <span>·</span>
                    <span>{batch?.code}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">{group?.name ?? 'Recital Circle'}</p>
                  <p className="text-sm text-[#525D56]">Revision Scope: {session.revisionMaterial}</p>
                  {session.instructions && (<p className="text-xs text-[#525D56]">Instructions: {session.instructions}</p>)}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={session.participationStatus} />
                  <a href={session.zoomLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors">
                    <span>Zoom Room</span><ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Weekly Recital Session" description="Publish a new Zoom recital session and revision scope for one of your recital circles.">
        <form onSubmit={handleScheduleSession} className="space-y-4">
          {formError && (<div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" /><span>{formError}</span></div>)}
          <FieldWrapper label="Recital Group" htmlFor="rec-group-m" required><Select id="rec-group-m" value={groupId} onChange={(e) => handleGroupChange(e.target.value)}>{teacherGroups.map((g) => (<option key={g.id} value={g.id}>{g.name}</option>))}</Select></FieldWrapper>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper label="Session Date" htmlFor="rec-date-m" required><Input id="rec-date-m" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></FieldWrapper>
            <FieldWrapper label="Time Label" htmlFor="rec-time-m" required><Input id="rec-time-m" value={timeLabel} onChange={(e) => setTimeLabel(e.target.value)} placeholder="19:00 AST (16:00 GMT)" /></FieldWrapper>
          </div>
          <FieldWrapper label="Revision Material Scope" htmlFor="rec-material-m" required><Input id="rec-material-m" value={revisionMaterial} onChange={(e) => setRevisionMaterial(e.target.value)} placeholder="e.g., Al-Arba'een Hadith 1–20 + Al-Usool Review" /></FieldWrapper>
          <FieldWrapper label="Zoom Meeting URL" htmlFor="rec-zoom-m" required><Input id="rec-zoom-m" type="url" value={zoomLink} onChange={(e) => setZoomLink(e.target.value)} placeholder="https://zoom.us/j/..." /></FieldWrapper>
          <FieldWrapper label="Session Instructions (Optional)" htmlFor="rec-inst-m"><Input id="rec-inst-m" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Preparation guidelines for students..." /></FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Publish Recital Session</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
