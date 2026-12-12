'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarDays, ClipboardCheck, Lock, Video } from 'lucide-react';
import { Examination } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';

export type StudentExamRow = Examination & {
  eligibility: {
    isEligible: boolean;
    eligibilitySource: string;
    exceptionReason: string | null;
  } | null;
  paper: { id: string; durationMinutes: number } | null;
  session: {
    status: string;
    score: string | null;
    percentage: string | null;
    passed: boolean | null;
  } | null;
};

export function ExamCard({
  exam,
  matn,
}: {
  exam: StudentExamRow;
  matn?: { title: string };
}) {
  const renderWrittenCTA = () => {
    if (!exam.paper) {
      return <span className="text-sm text-[#737B75]">No paper published yet</span>;
    }
    if (!exam.eligibility || !exam.eligibility.isEligible) {
      return (
        <span className="inline-flex items-center gap-1.5 text-sm text-[#737B75]">
          <Lock className="w-4 h-4" aria-hidden="true" />
          Not eligible for this examination
        </span>
      );
    }
    if (exam.session?.status === 'in_progress') {
      return (
        <Link
          href={`/student/exam/${exam.id}`}
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
        >
          Resume Exam
        </Link>
      );
    }
    if (!exam.session && exam.availabilityStatus === 'open') {
      return (
        <Link
          href={`/student/exam/${exam.id}`}
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
        >
          Start Exam
        </Link>
      );
    }
    if (exam.session?.status === 'graded') {
      return (
        <div className="flex flex-col items-end gap-1.5">
          <StatusBadge status={exam.session.passed ? 'pass' : 'fail'} />
          {exam.session.percentage != null && (
            <span className="text-sm font-semibold font-mono-tabular text-[#1E6B4B]">
              {parseFloat(exam.session.percentage).toFixed(1)}%
            </span>
          )}
        </div>
      );
    }
    if (exam.availabilityStatus === 'upcoming') {
      return (
        <span className="text-xs text-[#737B75]">Scheduled: {exam.scheduledDate}</span>
      );
    }
    return <StatusBadge status={exam.availabilityStatus as Parameters<typeof StatusBadge>[0]['status']} />;
  };

  return (
    <Card>
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#173D35]">
              {exam.type === 'oral' ? (
                <Video className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {exam.type === 'oral' ? 'Oral Examination (Zoom)' : 'Written Examination'}
              </span>
            </span>
            {matn && (
              <>
                <span aria-hidden="true">·</span>
                <span>{matn.title}</span>
              </>
            )}
          </div>
          <h2 className="text-lg font-semibold text-[#202923]">{exam.title}</h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#525D56]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-[#737B75]" aria-hidden="true" />
              <span className="font-mono-tabular">{exam.scheduledDate}</span>
            </span>
            {exam.timeSlot && <span>Slot: {exam.timeSlot}</span>}
            {exam.timeZone && <span>TZ: {exam.timeZone}</span>}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-3 shrink-0">
          <StatusBadge status={exam.availabilityStatus as Parameters<typeof StatusBadge>[0]['status']} />
          <div className="flex flex-wrap items-center gap-2">
            {exam.type === 'oral' && exam.zoomLink && (
              <a
                href={exam.zoomLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap"
              >
                Open Zoom Slot
              </a>
            )}
            {exam.type === 'written' && renderWrittenCTA()}
          </div>
        </div>
      </div>
    </Card>
  );
}
