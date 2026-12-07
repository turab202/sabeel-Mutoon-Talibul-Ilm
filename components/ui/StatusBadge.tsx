import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  MinusCircle,
  RotateCcw,
  Send,
} from 'lucide-react';
import { ApplicationStatus, SubmissionStatus } from '@/types/domain';
import { cn } from '@/lib/utils';

type AnyStatus =
  | SubmissionStatus
  | ApplicationStatus
  | 'active'
  | 'completed'
  | 'upcoming'
  | 'open'
  | 'scheduled'
  | 'attended'
  | 'absent'
  | 'excused'
  | 'enrolling'
  | 'paused'
  | 'published'
  | 'pass'
  | 'fail'
  | 'not_applicable'
  | 'archived'
  | 'on_leave';

const STATUS_MAP: Record<
  AnyStatus,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  not_submitted: {
    label: 'Not submitted',
    colorClass: 'text-[#737B75] border-[#E7E9E3] bg-[#F7F5ED]',
    Icon: MinusCircle,
  },
  draft: {
    label: 'Draft saved',
    colorClass: 'text-[#525D56] border-[#D4D8CE] bg-[#EFECE0]/60',
    Icon: FileEdit,
  },
  submitted: {
    label: 'Submitted',
    colorClass: 'text-[#3B5B6D] border-[#CBD8DF] bg-[#F2F6F8]',
    Icon: Send,
  },
  pending_review: {
    label: 'Pending review',
    colorClass: 'text-[#3B5B6D] border-[#CBD8DF] bg-[#F2F6F8]',
    Icon: Clock,
  },
  accepted: {
    label: 'Accepted',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  correction_needed: {
    label: 'Correction needed',
    colorClass: 'text-[#B4690E] border-[#ECD5B4] bg-[#FDF8F0]',
    Icon: AlertCircle,
  },
  resubmission_required: {
    label: 'Resubmission required',
    colorClass: 'text-[#B42318] border-[#F0C7C3] bg-[#FDF3F2]',
    Icon: RotateCcw,
  },
  under_review: {
    label: 'Under review',
    colorClass: 'text-[#3B5B6D] border-[#CBD8DF] bg-[#F2F6F8]',
    Icon: Clock,
  },
  interview_scheduled: {
    label: 'Reading check scheduled',
    colorClass: 'text-[#173D35] border-[#C6D5CF] bg-[#F1F6F4]',
    Icon: Clock,
  },
  waitlisted: {
    label: 'Waitlisted',
    colorClass: 'text-[#B4690E] border-[#ECD5B4] bg-[#FDF8F0]',
    Icon: Clock,
  },
  declined: {
    label: 'Declined',
    colorClass: 'text-[#B42318] border-[#F0C7C3] bg-[#FDF3F2]',
    Icon: AlertCircle,
  },
  active: {
    label: 'Active',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-[#173D35] border-[#C6D5CF] bg-[#F1F6F4]',
    Icon: CheckCircle2,
  },
  upcoming: {
    label: 'Upcoming',
    colorClass: 'text-[#3B5B6D] border-[#CBD8DF] bg-[#F2F6F8]',
    Icon: Clock,
  },
  open: {
    label: 'Open',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  scheduled: {
    label: 'Scheduled',
    colorClass: 'text-[#3B5B6D] border-[#CBD8DF] bg-[#F2F6F8]',
    Icon: Clock,
  },
  attended: {
    label: 'Attended',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  absent: {
    label: 'Absent',
    colorClass: 'text-[#B42318] border-[#F0C7C3] bg-[#FDF3F2]',
    Icon: AlertCircle,
  },
  excused: {
    label: 'Excused',
    colorClass: 'text-[#B4690E] border-[#ECD5B4] bg-[#FDF8F0]',
    Icon: Clock,
  },
  enrolling: {
    label: 'Enrolling',
    colorClass: 'text-[#173D35] border-[#C6D5CF] bg-[#F1F6F4]',
    Icon: Clock,
  },
  paused: {
    label: 'Paused',
    colorClass: 'text-[#737B75] border-[#E7E9E3] bg-[#F7F5ED]',
    Icon: MinusCircle,
  },
  published: {
    label: 'Published',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  pass: {
    label: 'Passed',
    colorClass: 'text-[#1E6B4B] border-[#C2DFD2] bg-[#EFF7F3]',
    Icon: CheckCircle2,
  },
  fail: {
    label: 'Did Not Pass',
    colorClass: 'text-[#B42318] border-[#F0C7C3] bg-[#FDF3F2]',
    Icon: AlertCircle,
  },
  not_applicable: {
    label: 'N/A',
    colorClass: 'text-[#737B75] border-[#E7E9E3] bg-[#F7F5ED]',
    Icon: MinusCircle,
  },
  archived: {
    label: 'Archived',
    colorClass: 'text-[#737B75] border-[#E7E9E3] bg-[#F7F5ED]',
    Icon: MinusCircle,
  },
  on_leave: {
    label: 'On Leave',
    colorClass: 'text-[#B4690E] border-[#ECD5B4] bg-[#FDF8F0]',
    Icon: Clock,
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: AnyStatus;
  className?: string;
}) {
  const config = STATUS_MAP[status];
  const Icon = config.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0',
        config.colorClass,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
