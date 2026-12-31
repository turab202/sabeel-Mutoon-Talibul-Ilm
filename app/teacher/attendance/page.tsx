'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { RecitalParticipationStatus } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherRecitalSessions } from '@/hooks/teacher/useTeacherRecitalSessions';
import { useTeacherRecitalGroups } from '@/hooks/teacher/useTeacherRecitalGroups';
import { useTeacherStudents } from '@/hooks/teacher/useTeacherStudents';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import type { ApiRecitalSessionRow, ApiRecitalGroupRow, ApiTeacherStudentRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const STATUS_OPTIONS: { value: RecitalParticipationStatus; label: string }[] = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'attended', label: 'Attended' },
  { value: 'absent', label: 'Absent' },
  { value: 'excused', label: 'Excused' },
];

// ── Mock-mode page ────────────────────────────────────────────────────────────

function MockAttendancePage() {
  const {
    activeTeacher,
    batches,
    students,
    recitalGroups,
    recitalSessions,
    updateRecitalSessionMock,
  } = useSabeel();

  const teacherSessions = useMemo(
    () =>
      recitalSessions.filter((s) =>
        activeTeacher.assignedBatchIds.includes(s.batchId)
      ),
    [recitalSessions, activeTeacher.assignedBatchIds]
  );

  const teacherGroups = useMemo(
    () =>
      recitalGroups.filter((g) =>
        activeTeacher.assignedBatchIds.includes(g.batchId)
      ),
    [recitalGroups, activeTeacher.assignedBatchIds]
  );

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftMarks, setDraftMarks] = useState<Record<string, string>>({});
  const [savedSessionId, setSavedSessionId] = useState<string | null>(null);

  const handleStatusUpdate = (
    sessionId: string,
    status: RecitalParticipationStatus,
    currentNote: string,
    currentMark: string
  ) => {
    const parsedMark = currentMark.trim() === '' ? undefined : Number(currentMark);
    updateRecitalSessionMock({
      sessionId,
      participationStatus: status,
      notes: currentNote.trim() || undefined,
      recitalMarksAwarded: parsedMark,
    });
    setSavedSessionId(sessionId);
  };

  const handleSaveNotesOnly = (
    sessionId: string,
    status: RecitalParticipationStatus,
    currentNote: string,
    currentMark: string
  ) => {
    const parsedMark = currentMark.trim() === '' ? undefined : Number(currentMark);
    updateRecitalSessionMock({
      sessionId,
      participationStatus: status,
      notes: currentNote.trim(),
      recitalMarksAwarded: parsedMark,
    });
    setSavedSessionId(sessionId);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Live Participation · {teacherSessions.length} Tracked Recital Sessions
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Recital Attendance &amp; Session Notes
        </h1>
        <p className="text-sm text-[#525D56]">
          Mark student participation status across weekly recital circles and record teacher
          observations on live recitation fluency.
        </p>
      </div>

      <div className="space-y-4">
        {teacherSessions.map((session) => {
          const group = recitalGroups.find((g) => g.id === session.groupId);
          const batch = batches.find((b) => b.id === session.batchId);
          const groupStudents = students.filter((st) =>
            group?.studentIds.includes(st.id)
          );
          const noteValue = draftNotes[session.id] ?? session.notes ?? '';
          const markValue =
            draftMarks[session.id] ??
            (session.recitalMarksAwarded !== undefined
              ? String(session.recitalMarksAwarded)
              : '');

          return (
            <Card key={session.id}>
              <CardHeader
                title={`${group?.name ?? 'Recital Circle'} — ${session.date}`}
                subtitle={`${batch?.code ?? ''} · ${session.timeLabel} · Material: ${session.revisionMaterial}`}
                action={<StatusBadge status={session.participationStatus} />}
              />

              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#525D56]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#202923]">
                    <UserCheck className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    Circle Students:
                  </span>
                  {groupStudents.map((st) => (
                    <span
                      key={st.id}
                      className="px-2.5 py-1 rounded-md bg-[#FAF8F2] border border-[#E7E9E3] text-[#202923]"
                    >
                      {st.fullName}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
                  <div className="lg:col-span-5">
                    <FieldWrapper
                      label="Session Participation Notes"
                      htmlFor={`att-note-${session.id}`}
                    >
                      <Input
                        id={`att-note-${session.id}`}
                        value={noteValue}
                        onChange={(e) => {
                          setSavedSessionId(null);
                          setDraftNotes((prev) => ({
                            ...prev,
                            [session.id]: e.target.value,
                          }));
                        }}
                        placeholder="Record recitation accuracy, attendance excuse, or follow-up items..."
                      />
                    </FieldWrapper>
                  </div>

                  <div className="lg:col-span-2">
                    <FieldWrapper
                      label={`Marks / ${session.maxRecitalMarks ?? 2.5}`}
                      htmlFor={`att-mark-${session.id}`}
                    >
                      <Input
                        id={`att-mark-${session.id}`}
                        type="number"
                        step="0.5"
                        min={0}
                        max={session.maxRecitalMarks ?? 2.5}
                        value={markValue}
                        onChange={(e) => {
                          setSavedSessionId(null);
                          setDraftMarks((prev) => ({
                            ...prev,
                            [session.id]: e.target.value,
                          }));
                        }}
                        placeholder="2.5"
                      />
                    </FieldWrapper>
                  </div>

                  <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
                    {STATUS_OPTIONS.map((opt) => (
                      <Button
                        key={opt.value}
                        size="sm"
                        variant={
                          session.participationStatus === opt.value ? 'primary' : 'outline'
                        }
                        onClick={() =>
                          handleStatusUpdate(session.id, opt.value, noteValue, markValue)
                        }
                      >
                        {opt.label}
                      </Button>
                    ))}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        handleSaveNotesOnly(
                          session.id,
                          session.participationStatus,
                          noteValue,
                          markValue
                        )
                      }
                    >
                      Save Note &amp; Marks
                    </Button>
                  </div>
                </div>

                {savedSessionId === session.id && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Attendance and session notes updated in shared student recital history.
                    </span>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Recital Group Attendance Roster"
          subtitle="Overview of student circle memberships across assigned cohorts"
        />
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {teacherGroups.map((group) => {
            const members = students.filter((st) => group.studentIds.includes(st.id));
            return (
              <div
                key={group.id}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#202923]">{group.name}</p>
                  <span className="text-xs font-mono-tabular text-[#737B75]">
                    {group.dayOfWeek}
                  </span>
                </div>
                <div className="divide-y divide-[#E7E9E3]">
                  {members.map((st) => (
                    <div
                      key={st.id}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-[#202923]">{st.fullName}</span>
                      <span className="text-[#737B75]">{st.timeZone}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// ── Real-mode session card ────────────────────────────────────────────────────

interface RealSessionCardProps {
  session: ApiRecitalSessionRow;
  group: ApiRecitalGroupRow | undefined;
  students: ApiTeacherStudentRow[];
}

function RealSessionCard({ session, group, students }: RealSessionCardProps) {
  // attendance[studentId] = 'participated' | 'absent'
  const [attendance, setAttendance] = useState<Record<string, 'participated' | 'absent'>>(() => {
    const init: Record<string, 'participated' | 'absent'> = {};
    students.forEach((s) => { init[s.id] = 'absent'; });
    return init;
  });
  // recitedFullMatn[studentId] — did the student recite the complete current Matn?
  // Required for BOTH written and oral exam eligibility.
  const [recitedFullMatn, setRecitedFullMatn] = useState<Record<string, boolean>>({});
  // isOralExamSession — teacher marks this session as an oral exam session
  // Only then do the oralExamMark fields appear.
  const [isOralExamSession, setIsOralExamSession] = useState(false);
  // oralExamMark[studentId] — only filled when isOralExamSession=true
  const [oralExamMarks, setOralExamMarks] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = () => {
    setSaving(true);
    setSaveError(null);
    const participations = students.map((s) => {
      const participated = attendance[s.id] === 'participated';
      const rawMark = oralExamMarks[s.id]?.trim();
      const oralExamMark =
        isOralExamSession && participated && rawMark !== '' && rawMark !== undefined
          ? parseFloat(rawMark)
          : null;
      return {
        studentId: s.id,
        participated,
        recitedFullMatn: participated ? (recitedFullMatn[s.id] ?? false) : false,
        oralExamMark: isNaN(oralExamMark as number) ? null : oralExamMark,
        teacherNotes: notes[s.id]?.trim() || undefined,
      };
    });
    apiFetch(`/api/teacher/recital-sessions/${session.id}/attendance`, {
      method: 'POST',
      body: { participations },
    })
      .then(() => {
        setSaved(true);
        setTimeout(() => setSaved(false), 4000);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiClientError) {
          setSaveError(err.message);
        } else {
          setSaveError('فشل حفظ الحضور. يرجى المحاولة مرة أخرى.');
        }
      })
      .finally(() => setSaving(false));
  };

  return (
    <Card>
      <CardHeader
        title={`${group?.name ?? 'Recital Circle'} — ${session.date}`}
        subtitle={`${session.timeLabel} · Material: ${session.revisionMaterial}`}
      />
      <div className="mt-4 space-y-4">

        {/* Oral exam session toggle */}
        <div className="flex items-center gap-3 p-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg">
          <input
            id={`oral-exam-toggle-${session.id}`}
            type="checkbox"
            checked={isOralExamSession}
            onChange={(e) => setIsOralExamSession(e.target.checked)}
            className="w-4 h-4 rounded border-[#D4D8CE] accent-[#173D35] cursor-pointer"
          />
          <label htmlFor={`oral-exam-toggle-${session.id}`} className="text-sm font-medium text-[#202923] cursor-pointer select-none">
            This session includes an oral exam — enable marks entry
          </label>
        </div>

        <div className="space-y-2">
          {students.length === 0 ? (
            <p className="text-sm text-[#737B75]">No students found for this session&apos;s batch.</p>
          ) : (
            <div className="divide-y divide-[#E7E9E3]">
              {students.map((student) => {
                const participated = attendance[student.id] === 'participated';
                return (
                  <div key={student.id} className="py-3 space-y-2">
                    {/* Row 1: name + participated/absent buttons */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-3 font-medium text-sm text-[#202923]">
                        {student.fullName}
                      </div>
                      <div className="md:col-span-3 flex gap-2">
                        <Button
                          size="sm"
                          variant={participated ? 'primary' : 'outline'}
                          onClick={() =>
                            setAttendance((prev) => ({ ...prev, [student.id]: 'participated' }))
                          }
                        >
                          Participated
                        </Button>
                        <Button
                          size="sm"
                          variant={!participated ? 'primary' : 'outline'}
                          onClick={() => {
                            setAttendance((prev) => ({ ...prev, [student.id]: 'absent' }));
                            // Clear matn + mark when marked absent
                            setRecitedFullMatn((prev) => ({ ...prev, [student.id]: false }));
                            setOralExamMarks((prev) => ({ ...prev, [student.id]: '' }));
                          }}
                        >
                          Absent
                        </Button>
                      </div>
                      <div className="md:col-span-6">
                        <Input
                          value={notes[student.id] ?? ''}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [student.id]: e.target.value }))
                          }
                          placeholder="Teacher notes (optional)"
                        />
                      </div>
                    </div>

                    {/* Row 2: recitedFullMatn + oralExamMark — only when participated */}
                    {participated && (
                      <div className="ml-0 md:ml-[25%] flex flex-wrap items-center gap-4 pl-1">
                        {/* Recited full Matn checkbox — required for exam eligibility */}
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={recitedFullMatn[student.id] ?? false}
                            onChange={(e) =>
                              setRecitedFullMatn((prev) => ({
                                ...prev,
                                [student.id]: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded border-[#D4D8CE] accent-[#173D35]"
                          />
                          <span className="text-xs font-medium text-[#202923]">
                            Recited complete Matn
                            <span className="ml-1 text-[#1E6B4B] font-semibold">(exam eligibility)</span>
                          </span>
                        </label>

                        {/* Oral exam mark — only shown when session is oral exam */}
                        {isOralExamSession && (
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`oral-mark-${student.id}`}
                              className="text-xs font-medium text-[#202923] whitespace-nowrap"
                            >
                              Oral exam mark:
                            </label>
                            <input
                              id={`oral-mark-${student.id}`}
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={oralExamMarks[student.id] ?? ''}
                              onChange={(e) =>
                                setOralExamMarks((prev) => ({
                                  ...prev,
                                  [student.id]: e.target.value,
                                }))
                              }
                              placeholder="0–100"
                              className="w-24 h-8 px-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-sm text-[#202923] text-center focus:outline-none focus:ring-1 focus:ring-[#173D35]"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {saveError && (
          <div className="text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg px-3 py-2">
            {saveError}
          </div>
        )}

        {saved && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Attendance saved successfully.</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button size="sm" loading={saving} disabled={saving || students.length === 0} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save Attendance'}
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ── Real-mode page ────────────────────────────────────────────────────────────

function RealAttendancePage() {
  const sessionsQuery = useTeacherRecitalSessions();
  const groupsQuery = useTeacherRecitalGroups();
  const studentsQuery = useTeacherStudents();

  if (sessionsQuery.isLoading || groupsQuery.isLoading || studentsQuery.isLoading) {
    return <QuerySkeleton text="جارٍ تحميل جلسات التلاوة…" />;
  }
  if (sessionsQuery.error) {
    return (
      <QueryError error={sessionsQuery.error} onRetry={() => { void sessionsQuery.refetch(); }} />
    );
  }

  const sessions = sessionsQuery.data ?? [];
  const groups = groupsQuery.data ?? [];
  const allStudents = studentsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Live Participation · {sessions.length} Tracked Recital Sessions
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Recital Attendance &amp; Session Notes
        </h1>
        <p className="text-sm text-[#525D56]">
          Mark student participation status across weekly recital circles and record teacher
          observations on live recitation fluency.
        </p>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 text-center text-sm text-[#737B75]">
          لا توجد جلسات تلاوة مسجلة حتى الآن.
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const group = groups.find((g) => g.id === session.groupId);
            const batchStudents = allStudents.filter((s) => s.batchId === session.batchId);
            return (
              <RealSessionCard
                key={session.id}
                session={session}
                group={group}
                students={batchStudents}
              />
            );
          })}
        </div>
      )}

      {groups.length > 0 && (
        <Card>
          <CardHeader
            title="Recital Group Roster"
            subtitle="Overview of recital circles across assigned cohorts"
          />
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((group) => (
              <div
                key={group.id}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#202923]">{group.name}</p>
                  <span className="text-xs font-mono-tabular text-[#737B75]">
                    {group.dayOfWeek}
                  </span>
                </div>
                <p className="text-xs text-[#737B75]">{group.displaySchedule}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

// ── Page export ───────────────────────────────────────────────────────────────

export default function TeacherAttendancePage() {
  if (isMock) return <MockAttendancePage />;
  return <RealAttendancePage />;
}
