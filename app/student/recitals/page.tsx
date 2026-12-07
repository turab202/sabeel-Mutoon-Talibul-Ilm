'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, ExternalLink, Users, Video } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';

export default function StudentRecitalsPage() {
  const {
    activeStudent,
    activeStudentBatch,
    recitalGroups,
    recitalSessions,
    teachers,
  } = useSabeel();

  const myGroup = recitalGroups.find((g) => g.id === activeStudent.recitalGroupId);
  const groupTeacher = teachers.find((t) => t.id === myGroup?.teacherId);
  const mySessions = workspaceService.getStudentRecitals(recitalSessions, activeStudent);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          {activeStudentBatch.code} · Your Time Zone: {activeStudent.timeZone}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Weekly Group Recitals
        </h1>
        <p className="text-sm text-[#525D56]">
          Only your assigned recital circle, revision material, Zoom link, and attendance record
          appear below.
        </p>
      </div>

      {myGroup ? (
        <Card>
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
        </Card>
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
