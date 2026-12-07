'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { RecitalParticipationStatus } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';

const STATUS_OPTIONS: { value: RecitalParticipationStatus; label: string }[] = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'attended', label: 'Attended' },
  { value: 'absent', label: 'Absent' },
  { value: 'excused', label: 'Excused' },
];

export default function TeacherAttendancePage() {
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
