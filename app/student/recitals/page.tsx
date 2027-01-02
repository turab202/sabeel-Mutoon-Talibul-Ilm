'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, ExternalLink, Users, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { LiveSessionBanner } from '@/components/shared/LiveSessionBanner';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';
import { useStudentProfile } from '@/hooks/student/useStudentProfile';
import { useStudentRecitals } from '@/hooks/student/useStudentRecitals';
import type { ApiStudentRecitalRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function participationBadgeStatus(
  status: ApiStudentRecitalRow['participationStatus']
): 'scheduled' | 'attended' | 'absent' {
  if (status === 'participated') return 'attended';
  if (status === 'absent') return 'absent';
  return 'scheduled';
}

function RealRecitalsView({
  batchCode,
  timeZone,
  sessions,
}: {
  batchCode: string;
  timeZone: string;
  sessions: ApiStudentRecitalRow[];
}) {
  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 space-y-1">
        <p className="text-xs text-[#737B75]">
          {batchCode} · Your Time Zone: {timeZone}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Weekly Group Recitals
        </h1>
        <p className="text-sm text-[#525D56]">
          Join your assigned group and prepare the revision portion shown for the live recital.
        </p>
      </header>

      <LiveSessionBanner sessions={sessions} />

      <section>
        <CardHeader
          title="Assigned Recital Group"
          subtitle="Session times and Zoom links for your assigned recital circle"
          action={
            <Link
              href="/student/settings"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED] whitespace-nowrap"
            >
              <span>Update My Time Zone</span>
            </Link>
          }
        />
        <p className="mt-3 text-xs text-[#525D56]">
          Group scheduling details are managed by your teachers; the session list below shows the
          dates, revision portions, and Zoom links for your circle.
        </p>
      </section>

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#202923]">
          Scheduled &amp; Past Sessions ({sessions.length})
        </h2>
        {sessions.length === 0 ? (
          <EmptyState
            title="No recital sessions scheduled yet"
            description="Upcoming weekly group recital dates and revision portions will appear here."
          />
        ) : (
          sessions.map((session) => (
            <Card key={session.sessionId}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular font-medium text-[#202923]">
                      {session.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{session.timeLabel}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    {session.revisionMaterial}
                  </h3>
                  {session.instructions && (
                    <p className="text-xs text-[#525D56]">
                      Instructions: {session.instructions}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={participationBadgeStatus(session.participationStatus)} />
                  {session.participationStatus === null && session.zoomLink && (
                    <a
                      href={session.zoomLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#173D35] text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A] whitespace-nowrap"
                    >
                      <span>Join Zoom Meeting</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export default function StudentRecitalsPage() {
  const {
    activeStudent,
    activeStudentBatch,
    recitalGroups,
    recitalSessions,
    teachers,
  } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const profileQ = useStudentProfile({ enabled: !isMock });
  const recitalsQ = useStudentRecitals({ enabled: !isMock });

  const myGroup = recitalGroups.find((g) => g.id === activeStudent.recitalGroupId);
  const groupTeacher = teachers.find((t) => t.id === myGroup?.teacherId);
  const mySessions = workspaceService.getStudentRecitals(recitalSessions, activeStudent);

  if (!isMock) {
    const realError = batchQ.error ?? profileQ.error ?? recitalsQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void recitalsQ.refetch()} />;
    }
    if (batchQ.isLoading || profileQ.isLoading || recitalsQ.isLoading) {
      return <QuerySkeleton text="Loading your recital schedule…" variant="list" />;
    }
    return (
      <RealRecitalsView
        batchCode={batchQ.data?.code ?? ''}
        timeZone={profileQ.data?.timeZone ?? batchQ.data?.timeZone ?? ''}
        sessions={recitalsQ.data ?? []}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E7E9E3] pb-5 space-y-1">
        <p className="text-xs text-[#737B75]">
          {activeStudentBatch.code} · Your Time Zone: {activeStudent.timeZone}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Weekly Group Recitals
        </h1>
        <p className="text-sm text-[#525D56]">
          Join your assigned group and prepare the revision portion shown for the live recital.
        </p>
      </header>

      {/* Live session countdown — built from mock recital session dates + group timeUtc */}
      {myGroup && (
        <LiveSessionBanner
          sessions={[]}
          mockSessions={mySessions.map((s) => ({
            date: s.date,
            timeLabel: s.timeLabel,
            timeUtc: myGroup.timeUtc,
            zoomLink: s.zoomLink,
            revisionMaterial: s.revisionMaterial,
            participationStatus: s.participationStatus === 'scheduled' ? null : s.participationStatus as 'participated' | 'absent' | null,
          }))}
        />
      )}

      {myGroup ? (
        <section>
          <CardHeader
            title={myGroup.name}
            subtitle={`Instructor: ${groupTeacher?.fullName ?? 'Assigned Teacher'} · Cohort Schedule: ${myGroup.displaySchedule}`}
            action={
              <a
                href={myGroup.zoomMeetingLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Join Group Zoom</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            }
          />
          <div className="mt-4 flex flex-wrap items-center gap-6 text-xs text-[#525D56]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
              <span>
                Base Reference: <span className="font-mono-tabular">{myGroup.timeUtc}</span> · Your
                Profile Time Zone: <span className="font-medium text-[#202923]">{activeStudent.timeZone}</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
              <span>{myGroup.studentIds.length} students in this recital circle</span>
            </span>
            <Link href="/student/settings" className="text-[#173D35] font-medium hover:underline">
              Update My Time Zone
            </Link>
          </div>
        </section>
      ) : (
        <EmptyState
          title="No Recital Group Assigned"
          description="Your teacher or administrator will assign your weekly recital group shortly."
        />
      )}

      <div className="space-y-4">
        <h2 className="text-base font-semibold text-[#202923]">
          Scheduled &amp; Past Sessions ({mySessions.length})
        </h2>
        {mySessions.length === 0 ? (
          <EmptyState
            title="No recital sessions scheduled yet"
            description="Upcoming weekly group recital dates and revision portions will appear here."
          />
        ) : (
          mySessions.map((session) => (
            <Card key={session.id}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular font-medium text-[#202923]">
                      {session.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{session.timeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Group TZ: {session.timeZone}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    {session.revisionMaterial}
                  </h3>
                  {session.instructions && (
                    <p className="text-xs text-[#525D56]">
                      Instructions: {session.instructions}
                    </p>
                  )}
                  {session.notes && (
                    <p className="text-xs text-[#525D56] pt-0.5">
                      Teacher Note: {session.notes}
                    </p>
                  )}
                  {session.recitalMarksAwarded !== undefined && (
                    <p className="text-xs font-medium text-[#173D35] font-mono-tabular">
                      Recital Marks: {session.recitalMarksAwarded} / {session.maxRecitalMarks ?? 2.5}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={session.participationStatus} />
                  {session.participationStatus === 'scheduled' && (
                    <a
                      href={session.zoomLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#173D35] text-xs font-medium text-[#FFFFFF] hover:bg-[#12312A] whitespace-nowrap"
                    >
                      <span>Join Zoom Meeting</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
