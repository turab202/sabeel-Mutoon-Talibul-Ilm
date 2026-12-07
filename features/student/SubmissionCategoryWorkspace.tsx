'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Lock,
} from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import {
  ACTIVE_MOCK_TODAY,
  formatShortDateLabel,
  getSubmissionDate,
  isSubmittedStatus,
  isWeeklyCompletedStatus,
  workspaceService,
} from '@/services/api/workspaceService';
import { AssignmentCategory } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { AudioRecorder } from '@/components/shared/AudioRecorder';
import { AudioPlayer } from '@/components/shared/AudioPlayer';

const CATEGORY_COPY: Record<
  AssignmentCategory,
  { heading: string; subtitle: string; code: string }
> = {
  daily_thathbeet: {
    code: 'Category A · Everyday (Sun–Sat)',
    heading: 'Daily Thathbeet',
    subtitle:
      'Recite from memory every day (Sun–Sat by 11:59 PM cohort time) reinforcing the Mutoon portions you are currently studying.',
  },
  new_memorization: {
    code: 'Category B · Once in Week (Sun–Sat)',
    heading: 'New Memorization',
    subtitle:
      'Recite your newly memorized Mutoon lines from memory once during the Sun–Sat week. Study the text and Shaykh audio in Lessons first, then record here without reading.',
  },
  weekly_thathbeet: {
    code: 'Category C · Once in Week (Completed Mutoon)',
    heading: 'Weekly Thathbeet',
    subtitle:
      'Recite full-book audio recordings from memory for completed Mutoon courses once during the Sun–Sat week (completed courses have no exams — only Weekly Thathbeet).',
  },
};

export function SubmissionCategoryWorkspace({
  category,
}: {
  category: AssignmentCategory;
}) {
  const {
    activeStudent,
    activeStudentBatch,
    assignments,
    submissions,
    mutoon,
    lessons,
    submitAudioMock,
  } = useSabeel();

  const [arabicSize, setArabicSize] = useState<'sm' | 'md' | 'lg'>('lg');
  const [showMatnForRevision, setShowMatnForRevision] = useState(false);
  const [isRecordingActive, setIsRecordingActive] = useState(false);
  const [showWeeklyResubmit, setShowWeeklyResubmit] = useState(false);

  const meta = CATEGORY_COPY[category];
  const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);
  const batchAssignments = workspaceService.getStudentAssignments(
    assignments,
    activeStudentBatch
  );
  const studentSubs = workspaceService.getStudentSubmissions(submissions, activeStudent.id);

  const matchingAssignments = useMemo(
    () =>
      batchAssignments
        .filter((a) => a.category === category)
        .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate)),
    [batchAssignments, category]
  );

  const defaultSelectedDate =
    matchingAssignments.find((a) => a.assignedDate === ACTIVE_MOCK_TODAY)?.assignedDate ??
    matchingAssignments[0]?.assignedDate ??
    ACTIVE_MOCK_TODAY;

  const [selectedDailyDate, setSelectedDailyDate] = useState<string>(defaultSelectedDate);

  const handleRecordingStateChange = (active: boolean) => {
    setIsRecordingActive(active);
    if (active) {
      setShowMatnForRevision(false);
    }
  };

  if (category === 'weekly_thathbeet' && !weeklyAllowed) {
    return (
      <div className="space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-2">
          <p className="text-xs text-[#737B75]">
            {meta.code} · {activeStudentBatch.code}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            {meta.heading}
          </h1>
          <p className="text-sm text-[#525D56]">{meta.subtitle}</p>
        </div>

        <EmptyState
          title="Weekly Thathbeet Is Not Assigned for Your Batch Yet"
          description={
            activeStudentBatch.weeklyThathbeetNote ??
            'Weekly Thathbeet applies only once your batch completes a Mutoon text and your teacher activates revision. Continue submitting your Daily Thathbeet and New Memorization.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/student/daily-thathbeet"
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                Open Daily Thathbeet
              </Link>
              <Link
                href="/student/new-memorization"
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-[#173D35] text-xs font-medium hover:bg-[#F7F5ED]"
              >
                Open New Memorization
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  if (matchingAssignments.length === 0) {
    return (
      <EmptyState
        title={`No ${meta.heading} assignment scheduled`}
        description="Your instructor has not published an assignment in this category for the current week."
      />
    );
  }

  const completedBooks = mutoon.filter((m) =>
    activeStudentBatch.completedMutoonIds.includes(m.id)
  );

  const visibleAssignments =
    category === 'daily_thathbeet'
      ? [
          matchingAssignments.find((a) => a.assignedDate === selectedDailyDate) ??
            matchingAssignments[0],
        ]
      : matchingAssignments;

  const dailyCompletedCount =
    category === 'daily_thathbeet'
      ? matchingAssignments.filter((a) => {
          const s = studentSubs.find((sub) => sub.assignmentId === a.id);
          return Boolean(s && isSubmittedStatus(s.status));
        }).length
      : 0;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            {meta.code} · {activeStudentBatch.name}
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            {meta.heading}
          </h1>
          <p className="text-sm text-[#525D56] max-w-2xl">{meta.subtitle}</p>
        </div>

        <Link
          href="/student/materials"
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg border border-[#D4D8CE] bg-[#FAF8F2] text-[#173D35] text-xs font-medium hover:bg-[#EFECE0] shrink-0 self-start"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Study Portion Pack &amp; Audio First</span>
        </Link>
      </div>

      {/* Date Strip for Daily Thathbeet (Sun -> Sat) */}
      {category === 'daily_thathbeet' && (
        <Card>
          <CardHeader
            title={`Week ${matchingAssignments[0]?.weekNumber ?? ''} Daily Submission Calendar`}
            subtitle={`${dailyCompletedCount} of ${matchingAssignments.length} days submitted this week · Select a date to submit or inspect`}
          />
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {matchingAssignments.map((dayAssign) => {
              const daySub = studentSubs.find((s) => s.assignmentId === dayAssign.id);
              const dayStatus = daySub?.status ?? 'not_submitted';
              const isSelected =
                dayAssign.assignedDate ===
                (visibleAssignments[0]?.assignedDate ?? selectedDailyDate);
              const isToday = dayAssign.assignedDate === ACTIVE_MOCK_TODAY;
              const isDone = isSubmittedStatus(dayStatus);

              return (
                <button
                  key={dayAssign.id}
                  type="button"
                  disabled={isRecordingActive}
                  onClick={() => {
                    setSelectedDailyDate(dayAssign.assignedDate);
                    setShowMatnForRevision(false);
                  }}
                  className={`text-left rounded-xl p-3 border transition-colors space-y-1.5 ${
                    isRecordingActive ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                      : isDone
                      ? 'bg-[#EFF7F3] text-[#202923] border-[#C2DFD2] hover:border-[#173D35]'
                      : 'bg-[#FAF8F2] text-[#202923] border-[#E7E9E3] hover:border-[#C6A66B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[11px] font-semibold ${
                        isSelected ? 'text-[#EFECE0]' : 'text-[#525D56]'
                      }`}
                    >
                      {dayAssign.dayLabel?.slice(0, 3) ?? dayAssign.assignedDate}
                    </span>
                    {isToday && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-[#C6A66B] text-[#173D35]'
                            : 'bg-[#173D35] text-[#FFFFFF]'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </div>
                  <p className="font-mono-tabular text-xs font-semibold">
                    {dayAssign.assignedDate.slice(5)}
                  </p>
                  <p
                    className={`text-[11px] font-medium truncate ${
                      isSelected
                        ? 'text-[#EFECE0]'
                        : isDone
                        ? 'text-[#1E6B4B]'
                        : 'text-[#B4690E]'
                    }`}
                  >
                    {dayStatus === 'accepted'
                      ? 'Accepted'
                      : dayStatus === 'submitted' || dayStatus === 'pending_review'
                      ? 'Submitted'
                      : dayStatus === 'correction_needed' || dayStatus === 'resubmission_required'
                      ? 'Correction'
                      : 'Pending'}
                  </p>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {category === 'weekly_thathbeet' && completedBooks.length > 0 && (
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 text-xs text-[#525D56] flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#173D35]">Completed Mutoon Eligible for Revision:</span>
          {completedBooks.map((b, idx) => (
            <span key={b.id}>
              {b.title}
              {idx < completedBooks.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </div>
      )}

      {visibleAssignments.map((assignment) => {
        const sub = studentSubs.find((s) => s.assignmentId === assignment.id);
        const status = sub?.status ?? 'not_submitted';
        const subDate = sub ? getSubmissionDate(sub) : null;
        const weeklyCompleted =
          assignment.cadence === 'weekly_once' && isWeeklyCompletedStatus(status);
        const matn = mutoon.find((m) => m.id === assignment.mutoonId);
        const relatedLesson = lessons.find((l) => l.id === assignment.lessonId);
        const metnAudio = relatedLesson?.materials.find((m) => m.type === 'metn_audio');
        const shaykhAudio = relatedLesson?.materials.find((m) => m.type === 'shaykh_audio');

        return (
          <Card key={assignment.id}>
            <CardHeader
              title={assignment.title}
              subtitle={`${matn?.title ?? ''} · Week ${assignment.weekNumber} · ${
                assignment.cadence === 'daily'
                  ? `Date ${formatShortDateLabel(assignment.assignedDate)} · Due ${assignment.dueDate}`
                  : `Week Window ${assignment.weekStartDate ?? ''} to ${assignment.weekEndDate ?? ''} · Due ${assignment.dueDate}`
              } (${assignment.timeZone})`}
              action={<StatusBadge status={status} />}
            />

            <div className="mt-5 space-y-5">
              {/* Weekly-once completion confirmation */}
              {assignment.cadence === 'weekly_once' && (
                <div
                  className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                    weeklyCompleted
                      ? 'bg-[#EFF7F3] border-[#C2DFD2]'
                      : 'bg-[#FAF8F2] border-[#E7E9E3]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        weeklyCompleted ? 'text-[#1E6B4B]' : 'text-[#737B75]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5 text-xs">
                      <p className="font-semibold text-[#202923]">
                        {weeklyCompleted
                          ? `Completed for Week ${assignment.weekNumber}${
                              subDate ? ` · Submitted on ${formatShortDateLabel(subDate)}` : ''
                            }`
                          : 'Once-Weekly Submission (Any Day Sun–Sat)'}
                      </p>
                      <p className="text-[#525D56]">
                        {weeklyCompleted
                          ? 'Because this assignment is submitted once per week, no further recordings are needed this week unless a teacher requests a correction.'
                          : 'Submit your recording on any day between Sunday and Saturday to complete this requirement for the entire week.'}
                      </p>
                    </div>
                  </div>
                  {weeklyCompleted && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowWeeklyResubmit((prev) => !prev)}
                    >
                      {showWeeklyResubmit ? 'Hide Recorder' : 'Replace Recording'}
                    </Button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#737B75]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                  <span>
                    {assignment.cadence === 'daily'
                      ? `Assigned Day: ${formatShortDateLabel(assignment.assignedDate)} · ${assignment.portionLabel}`
                      : `Portion to Recite from Memory: ${assignment.portionLabel}`}
                  </span>
                </span>
                <span className="font-mono-tabular">
                  {sub ? `Attempts: ${sub.attemptNumber}` : 'No attempts recorded'}
                </span>
              </div>

              {/* Memorization Safeguard Panel (Matn hidden by default & locked during recording) */}
              <div
                className={`rounded-xl p-4 sm:p-5 border space-y-3 ${
                  isRecordingActive
                    ? 'bg-[#FDF8F0] border-[#ECD5B4]'
                    : 'bg-[#FAF8F2] border-[#E7E9E3]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Lock
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isRecordingActive ? 'text-[#B4690E]' : 'text-[#173D35]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#202923]">
                        {isRecordingActive
                          ? 'Live Recording Active — Matn Locked for Blind Recitation'
                          : 'Memorization Mode — Arabic Text Hidden by Default'}
                      </p>
                      <p className="text-xs text-[#525D56]">
                        {isRecordingActive
                          ? 'Text is automatically hidden while recording so your recitation is strictly from memory.'
                          : `Recite "${assignment.portionLabel}" from memory. Need to revise before recording? Study in Portion Packs or check the text first, then hide it before recording.`}
                      </p>
                    </div>
                  </div>

                  {!isRecordingActive && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMatnForRevision((prev) => !prev)}
                      className="shrink-0 self-start sm:self-center"
                    >
                      {showMatnForRevision ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide Text Before Recording</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Check Text Before Recording</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {showMatnForRevision && !isRecordingActive && (
                  <div className="space-y-3 pt-2 border-t border-[#E7E9E3]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#B4690E]">
                        Pre-recording revision view — will hide automatically as soon as you press Start Recording.
                      </span>
                      <div className="flex items-center gap-1 p-0.5 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
                        {(
                          [
                            { id: 'sm', label: 'Compact' },
                            { id: 'md', label: 'Standard' },
                            { id: 'lg', label: 'Reading' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setArabicSize(opt.id)}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                              arabicSize === opt.id
                                ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                                : 'text-[#525D56] hover:text-[#202923]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <ArabicTextBlock
                      title={matn?.arabicTitle ?? 'Pre-Recording Revision Reference'}
                      sourceLabel={assignment.portionLabel}
                      text={assignment.arabicExcerpt}
                      size={arabicSize}
                    />
                  </div>
                )}
              </div>

              {(metnAudio || shaykhAudio) && !isRecordingActive && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#737B75]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#202923]">
                      <Headphones className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                      <span>Pre-Recording Study Audio (Matn Recitation &amp; Shaykh Explanation)</span>
                    </span>
                    <Link
                      href="/student/materials"
                      className="inline-flex items-center gap-1 text-[#173D35] hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open Full Portion &amp; Explanation</span>
                    </Link>
                  </div>
                  {metnAudio && (
                    <AudioPlayer
                      title={metnAudio.title}
                      subtitle={metnAudio.description}
                      durationSeconds={metnAudio.durationSeconds ?? 120}
                    />
                  )}
                  {shaykhAudio && (
                    <AudioPlayer
                      title={shaykhAudio.title}
                      subtitle={shaykhAudio.description}
                      durationSeconds={shaykhAudio.durationSeconds ?? 900}
                    />
                  )}
                </div>
              )}

              {sub?.teacherFeedback && (
                <div
                  className={`rounded-xl p-4 border space-y-1 ${
                    status === 'accepted'
                      ? 'bg-[#EFF7F3] border-[#C2DFD2]'
                      : 'bg-[#FDF8F0] border-[#ECD5B4]'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#202923]">
                    Teacher Feedback · {sub.reviewerName} ({sub.reviewedAt})
                  </p>
                  <p className="text-sm text-[#202923] leading-relaxed">{sub.teacherFeedback}</p>
                </div>
              )}

              {sub && sub.status !== 'not_submitted' && sub.durationSeconds > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#737B75]">
                    Latest Recorded / Uploaded Submission ({sub.submittedAt ?? 'Saved draft'})
                  </p>
                  <AudioPlayer
                    title={`${assignment.portionLabel} — Attempt ${Math.max(1, sub.attemptNumber)}`}
                    subtitle={
                      sub.recordingSource === 'audio_upload'
                        ? 'Submitted audio file'
                        : 'Browser microphone recording'
                    }
                    durationSeconds={sub.durationSeconds}
                    srcUrl={sub.audioUrl}
                  />
                </div>
              )}

              {(!weeklyCompleted || showWeeklyResubmit) && (
                <AudioRecorder
                  assignmentTitle={assignment.title}
                  existingStatus={status}
                  onRecordingStateChange={handleRecordingStateChange}
                  onSaveDraft={(durationSeconds, recordingSource, audioUrl) =>
                    submitAudioMock({
                      assignmentId: assignment.id,
                      durationSeconds,
                      recordingSource,
                      audioUrl,
                      asDraft: true,
                    })
                  }
                  onSubmitAudio={(durationSeconds, recordingSource, audioUrl) =>
                    submitAudioMock({
                      assignmentId: assignment.id,
                      durationSeconds,
                      recordingSource,
                      audioUrl,
                      asDraft: false,
                    })
                  }
                />
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
