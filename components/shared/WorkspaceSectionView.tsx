'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, CalendarDays, ExternalLink, FileText, Image as ImageIcon, Video } from 'lucide-react';
import { WORKSPACE_NAVIGATION } from '@/config/navigation';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { UserRole } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { EmptyState } from '@/components/ui/EmptyState';
import { DataTable } from '@/components/ui/DataTable';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { AudioRecorder } from '@/components/shared/AudioRecorder';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Textarea } from '@/components/ui/Input';

export function WorkspaceSectionView({
  role,
  sectionSlug,
}: {
  role: UserRole;
  sectionSlug: string;
}) {
  const {
    activeStudent,
    activeStudentBatch,
    activeTeacher,
    batches,
    mutoon,
    courses,
    lessons,
    students,
    teachers,
    assignments,
    submissions,
    schedules,
    recitalSessions,
    examinations,
    announcements,
    notifications,
    applications,
    submitAudioMock,
    reviewSubmissionMock,
    markNotificationRead,
  } = useSabeel();

  const [reviewDrafts, setReviewDrafts] = useState<Record<string, string>>({});

  const targetHref = `/${role}/${sectionSlug}`;
  const navMeta = WORKSPACE_NAVIGATION[role].find((n) => n.href === targetHref);
  if (!navMeta) {
    notFound();
  }

  // STUDENT WORKSPACE ROUTES
  if (role === 'student') {
    const weeklyAllowed = workspaceService.isWeeklyThathbeetEligible(activeStudentBatch);
    const batchAssignments = workspaceService.getStudentAssignments(
      assignments,
      activeStudentBatch
    );
    const studentSubs = workspaceService.getStudentSubmissions(submissions, activeStudent.id);
    const studentCourses = workspaceService.getStudentCourses(courses, activeStudentBatch.id);
    const studentSchedules = workspaceService.getStudentSchedules(schedules, activeStudentBatch.id);
    const studentRecitals = workspaceService.getStudentRecitals(recitalSessions, activeStudent);
    const studentExams = workspaceService.getStudentExaminations(examinations, activeStudentBatch.id);

    if (
      sectionSlug === 'daily-thathbeet' ||
      sectionSlug === 'new-memorization' ||
      sectionSlug === 'weekly-thathbeet'
    ) {
      const category =
        sectionSlug === 'daily-thathbeet'
          ? 'daily_thathbeet'
          : sectionSlug === 'new-memorization'
          ? 'new_memorization'
          : 'weekly_thathbeet';

      if (category === 'weekly_thathbeet' && !weeklyAllowed) {
        return (
          <EmptyState
            title="Weekly Thathbeet Is Not Active for Your Batch"
            description={
              activeStudentBatch.weeklyThathbeetNote ??
              'Weekly Thathbeet only activates once your batch has completed at least one Mutoon text and your teacher schedules weekly revision.'
            }
            action={
              <Link
                href="/student/daily-thathbeet"
                className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium"
              >
                Go to Daily Thathbeet
              </Link>
            }
          />
        );
      }

      const assignment = batchAssignments.find((a) => a.category === category);
      if (!assignment) {
        return (
          <EmptyState
            title="No assignment scheduled yet"
            description="Your batch instructor has not published an assignment in this category for the current week."
          />
        );
      }

      const currentSub = studentSubs.find((s) => s.assignmentId === assignment.id);

      return (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={assignment.title}
              subtitle={`${activeStudentBatch.name} · Due ${assignment.dueDate} (${assignment.timeZone})`}
              action={<StatusBadge status={currentSub?.status ?? 'not_submitted'} />}
            />
            <div className="mt-5 space-y-5">
              <ArabicTextBlock
                title="Assigned Matn Portion"
                sourceLabel={assignment.portionLabel}
                text={assignment.arabicExcerpt}
                size="lg"
              />

              {currentSub?.teacherFeedback && (
                <div className="bg-[#FDF8F0] border border-[#ECD5B4] rounded-xl p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#B4690E]">
                    Teacher Review Note · {currentSub.reviewerName}
                  </p>
                  <p className="text-sm text-[#202923]">{currentSub.teacherFeedback}</p>
                </div>
              )}

              <AudioRecorder
                assignmentTitle={assignment.title}
                onSaveDraft={(durationSeconds, recordingSource) =>
                  submitAudioMock({
                    assignmentId: assignment.id,
                    durationSeconds,
                    recordingSource,
                    asDraft: true,
                  })
                }
                onSubmitAudio={(durationSeconds, recordingSource) =>
                  submitAudioMock({
                    assignmentId: assignment.id,
                    durationSeconds,
                    recordingSource,
                    asDraft: false,
                  })
                }
              />
            </div>
          </Card>
        </div>
      );
    }

    if (sectionSlug === 'submissions') {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Audio Submissions"
              subtitle={`Active assignments for ${activeStudentBatch.code}`}
            />
            <div className="mt-4 divide-y divide-[#E7E9E3]">
              {batchAssignments.map((a) => {
                const sub = studentSubs.find((s) => s.assignmentId === a.id);
                const href =
                  a.category === 'daily_thathbeet'
                    ? '/student/daily-thathbeet'
                    : a.category === 'new_memorization'
                    ? '/student/new-memorization'
                    : '/student/weekly-thathbeet';
                return (
                  <div
                    key={a.id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#202923]">{a.title}</p>
                      <p className="text-xs text-[#737B75] mt-0.5">
                        {a.portionLabel} · Due {a.dueDate} ({a.timeZone})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={sub?.status ?? 'not_submitted'} />
                      <Link
                        href={href}
                        className="text-xs font-medium text-[#173D35] hover:underline whitespace-nowrap"
                      >
                        Record / Update
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      );
    }

    if (sectionSlug === 'history') {
      return (
        <DataTable
          data={studentSubs}
          rowKey={(r) => r.id}
          searchPlaceholder="Filter submission history..."
          searchableText={(r) => `${r.mutoonTitle} ${r.portionLabel} ${r.status}`}
          filterOptions={[
            { label: 'Daily Thathbeet', value: 'daily_thathbeet' },
            { label: 'New Memorization', value: 'new_memorization' },
            { label: 'Weekly Thathbeet', value: 'weekly_thathbeet' },
          ]}
          filterValue={(r) => r.category}
          columns={[
            {
              key: 'mutoon',
              header: 'Mutoon & Portion',
              render: (r) => (
                <div>
                  <p className="font-medium text-[#202923]">{r.mutoonTitle}</p>
                  <p className="text-xs text-[#737B75]">{r.portionLabel}</p>
                </div>
              ),
            },
            {
              key: 'category',
              header: 'Category',
              render: (r) => (
                <span className="text-xs text-[#525D56]">
                  {r.category === 'daily_thathbeet'
                    ? 'Daily Thathbeet'
                    : r.category === 'new_memorization'
                    ? 'New Memorization'
                    : 'Weekly Thathbeet'}
                </span>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: 'submittedAt',
              header: 'Submitted',
              align: 'right',
              render: (r) => (
                <span className="font-mono-tabular text-xs text-[#737B75]">
                  {r.submittedAt ?? '—'}
                </span>
              ),
            },
          ]}
        />
      );
    }

    if (sectionSlug === 'materials') {
      const batchCourseIds = studentCourses.map((c) => c.id);
      const batchLessons = lessons.filter((l) => batchCourseIds.includes(l.courseId));

      return (
        <div className="space-y-6">
          {batchLessons.length === 0 ? (
            <EmptyState
              title="No lesson materials published yet"
              description="Materials added for your batch courses will appear here."
            />
          ) : (
            batchLessons.map((lesson) => (
              <Card key={lesson.id}>
                <CardHeader
                  title={`Lesson ${lesson.order}: ${lesson.title}`}
                  subtitle={`Assigned Portion: ${lesson.assignedPortion}`}
                  action={
                    <span className="font-arabic text-base text-[#173D35]" dir="rtl" lang="ar">
                      {lesson.arabicTitle}
                    </span>
                  }
                />
                <div className="mt-5 space-y-4">
                  {lesson.materials.map((mat) => {
                    if (mat.type === 'arabic_text' && mat.arabicContent) {
                      return (
                        <ArabicTextBlock
                          key={mat.id}
                          title={mat.title}
                          text={mat.arabicContent}
                          size="md"
                        />
                      );
                    }
                    if (mat.type === 'metn_audio' || mat.type === 'shaykh_audio') {
                      return (
                        <AudioPlayer
                          key={mat.id}
                          title={mat.title}
                          subtitle={mat.description}
                          durationSeconds={mat.durationSeconds ?? (mat.type === 'metn_audio' ? 120 : 600)}
                        />
                      );
                    }
                    return (
                      <div
                        key={mat.id}
                        className="flex items-center justify-between gap-3 bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-4 py-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {mat.type === 'book_photo' ? (
                            <ImageIcon className="w-4 h-4 text-[#173D35] shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-[#173D35] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-[#202923] truncate">{mat.title}</p>
                            <p className="text-xs text-[#737B75]">
                              {mat.fileSizeLabel ?? mat.pageReference ?? 'Study Resource'}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[#173D35]">Mock Resource</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))
          )}
        </div>
      );
    }

    if (sectionSlug === 'schedule') {
      return (
        <DataTable
          data={studentSchedules}
          rowKey={(r) => r.id}
          columns={[
            {
              key: 'date',
              header: 'Date & Day',
              render: (r) => (
                <div>
                  <p className="font-mono-tabular text-xs font-medium text-[#202923]">{r.date}</p>
                  <p className="text-xs text-[#737B75]">
                    {r.dayLabel} · Week {r.weekNumber}
                  </p>
                </div>
              ),
            },
            {
              key: 'daily',
              header: 'Daily Thathbeet',
              render: (r) => <span className="text-xs text-[#202923]">{r.dailyThathbeetPortion}</span>,
            },
            {
              key: 'new',
              header: 'New Memorization',
              render: (r) => <span className="text-xs text-[#202923]">{r.newMemorizationPortion}</span>,
            },
            {
              key: 'weekly',
              header: 'Weekly Thathbeet',
              render: (r) => (
                <span className="text-xs text-[#737B75]">
                  {r.weeklyThathbeetPortion ?? 'Not scheduled'}
                </span>
              ),
            },
            {
              key: 'deadline',
              header: 'Deadline',
              align: 'right',
              render: (r) => (
                <span className="font-mono-tabular text-xs text-[#525D56]">
                  {r.submissionDeadline}
                </span>
              ),
            },
          ]}
        />
      );
    }

    if (sectionSlug === 'recitals') {
      return (
        <div className="space-y-4">
          {studentRecitals.map((rec) => (
            <Card key={rec.id}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#737B75]">
                    <Video className="w-3.5 h-3.5 text-[#173D35]" />
                    <span className="font-mono-tabular">{rec.date}</span>
                    <span>·</span>
                    <span>{rec.timeLabel}</span>
                    <span>·</span>
                    <span>{rec.timeZone}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">{rec.revisionMaterial}</h3>
                  {rec.notes && <p className="text-xs text-[#525D56]">{rec.notes}</p>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={rec.participationStatus} />
                  <a
                    href={rec.zoomLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                  >
                    <span>Zoom Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
    }

    if (sectionSlug === 'examinations') {
      return (
        <div className="space-y-4">
          {studentExams.map((exam) => (
            <Card key={exam.id}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span>{exam.type === 'oral' ? 'Oral Examination (Zoom)' : 'Written Examination (Google Form)'}</span>
                    <span>·</span>
                    <span className="font-mono-tabular">{exam.scheduledDate}</span>
                    <span>·</span>
                    <span>{exam.timeSlot} ({exam.timeZone})</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">{exam.title}</h3>
                  {exam.scoreLabel && (
                    <p className="text-sm font-medium text-[#1E6B4B] font-mono-tabular">
                      Result: {exam.scoreLabel}
                    </p>
                  )}
                  {exam.teacherFeedback && (
                    <p className="text-xs text-[#525D56]">Feedback: {exam.teacherFeedback}</p>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={exam.availabilityStatus} />
                  {(exam.zoomLink || exam.googleFormUrl) && (
                    <a
                      href={exam.zoomLink ?? exam.googleFormUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#173D35] hover:bg-[#F7F5ED]"
                    >
                      <span>{exam.type === 'oral' ? 'Open Zoom Room' : 'Open Exam Form'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      );
    }

    if (sectionSlug === 'batch' || sectionSlug === 'courses' || sectionSlug === 'mutoon') {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={activeStudentBatch.name}
              subtitle={`${activeStudentBatch.code} · Time Zone: ${activeStudentBatch.timeZone}`}
              action={<StatusBadge status={activeStudentBatch.status} />}
            />
            <p className="text-sm text-[#525D56] mt-4 leading-relaxed">
              {activeStudentBatch.summary}
            </p>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {studentCourses.map((c) => {
                const matn = mutoon.find((m) => m.id === c.mutoonId);
                return (
                  <div
                    key={c.id}
                    className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#737B75]">{matn?.discipline}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="text-base font-semibold text-[#202923]">{c.title}</h3>
                    {matn && <ArabicTextBlock text={matn.sampleArabicExcerpt} size="sm" />}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      );
    }

    if (sectionSlug === 'announcements' || sectionSlug === 'notifications') {
      return (
        <div className="space-y-4">
          {sectionSlug === 'announcements'
            ? announcements
                .filter((a) => a.audience === 'all' || a.batchId === activeStudentBatch.id)
                .map((a) => (
                  <Card key={a.id}>
                    <div className="flex items-center justify-between text-xs text-[#737B75] mb-2">
                      <span>{a.authorName}</span>
                      <span className="font-mono-tabular">{a.publishedAt}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#202923]">{a.title}</h3>
                    <p className="text-sm text-[#525D56] mt-1.5 leading-relaxed">{a.body}</p>
                  </Card>
                ))
            : notifications
                .filter((n) => n.recipientRole === 'student')
                .map((n) => (
                  <Card key={n.id}>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#202923]">{n.title}</p>
                        <p className="text-xs text-[#525D56] mt-1">{n.message}</p>
                        <p className="text-[11px] font-mono-tabular text-[#737B75] mt-1.5">
                          {n.createdAt}
                        </p>
                      </div>
                      {!n.read && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markNotificationRead(n.id)}
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
        </div>
      );
    }

    // Profile & Settings
    return (
      <Card>
        <CardHeader title="Student Profile & Preferences" subtitle="Manage time zone and batch settings" />
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#737B75]">Full Name</p>
            <p className="font-medium text-[#202923] mt-0.5">{activeStudent.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Student Email</p>
            <p className="font-medium text-[#202923] mt-0.5">{activeStudent.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Enrolled Batch</p>
            <p className="font-medium text-[#202923] mt-0.5">{activeStudentBatch.name}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Local Time Zone</p>
            <p className="font-medium text-[#202923] mt-0.5">{activeStudent.timeZone}</p>
          </div>
        </div>
      </Card>
    );
  }

  // TEACHER WORKSPACE ROUTES
  if (role === 'teacher') {
    const teacherSubmissions = submissions.filter((s) =>
      activeTeacher.assignedBatchIds.includes(s.batchId)
    );

    if (
      sectionSlug === 'audio-review' ||
      sectionSlug === 'daily-submissions' ||
      sectionSlug === 'new-memorization' ||
      sectionSlug === 'weekly-thathbeet' ||
      sectionSlug === 'feedback'
    ) {
      const filtered = teacherSubmissions.filter((s) => {
        if (sectionSlug === 'daily-submissions') return s.category === 'daily_thathbeet';
        if (sectionSlug === 'new-memorization') return s.category === 'new_memorization';
        if (sectionSlug === 'weekly-thathbeet') return s.category === 'weekly_thathbeet';
        return s.status !== 'not_submitted';
      });

      return (
        <div className="space-y-5">
          {filtered.map((sub) => {
            const student = students.find((st) => st.id === sub.studentId);
            const batch = batches.find((b) => b.id === sub.batchId);
            const draft = reviewDrafts[sub.id] ?? sub.teacherFeedback ?? '';

            return (
              <Card key={sub.id}>
                <CardHeader
                  title={`${student?.fullName ?? 'Student'} — ${sub.portionLabel}`}
                  subtitle={`${batch?.code ?? ''} · ${sub.mutoonTitle} · ${sub.category.replace('_', ' ')}`}
                  action={<StatusBadge status={sub.status} />}
                />
                <div className="mt-4 space-y-4">
                  <AudioPlayer
                    title={`${student?.fullName ?? 'Student'} Recitation`}
                    subtitle={`Submitted ${sub.submittedAt ?? 'Draft'} · Attempt ${sub.attemptNumber}`}
                    durationSeconds={sub.durationSeconds || 90}
                  />

                  <FieldWrapper label="Teacher Feedback & Corrections" htmlFor={`fb-${sub.id}`}>
                    <Textarea
                      id={`fb-${sub.id}`}
                      rows={2}
                      value={draft}
                      onChange={(e) =>
                        setReviewDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      placeholder="Note tajweed, harakaat accuracy, or memorization fluency..."
                    />
                  </FieldWrapper>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      size="sm"
                      onClick={() =>
                        reviewSubmissionMock({
                          submissionId: sub.id,
                          status: 'accepted',
                          feedback: draft || 'Recitation accepted. Well done.',
                        })
                      }
                    >
                      Accept Submission
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        reviewSubmissionMock({
                          submissionId: sub.id,
                          status: 'correction_needed',
                          feedback: draft || 'Please review highlighted harakaat and resubmit.',
                        })
                      }
                    >
                      Request Correction
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      );
    }

    return (
      <Card>
        <CardHeader
          title={navMeta.label}
          subtitle={`Assigned to ${activeTeacher.fullName} · ${activeTeacher.assignedBatchIds.length} batches`}
        />
        <div className="mt-4 space-y-4">
          <DataTable
            data={students.filter((st) => activeTeacher.assignedBatchIds.includes(st.batchId))}
            rowKey={(r) => r.id}
            searchPlaceholder="Search assigned students..."
            searchableText={(r) => `${r.fullName} ${r.email}`}
            columns={[
              {
                key: 'name',
                header: 'Student',
                render: (r) => (
                  <div>
                    <p className="font-medium text-[#202923]">{r.fullName}</p>
                    <p className="text-xs text-[#737B75]">{r.timeZone}</p>
                  </div>
                ),
              },
              {
                key: 'batch',
                header: 'Batch',
                render: (r) => (
                  <span className="font-mono-tabular text-xs text-[#525D56]">
                    {batches.find((b) => b.id === r.batchId)?.code}
                  </span>
                ),
              },
              {
                key: 'progress',
                header: 'Completed',
                align: 'right',
                render: (r) => (
                  <span className="font-mono-tabular text-xs text-[#202923]">
                    {r.completedAssignments}/{r.totalAssigned}
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: () => <StatusBadge status="active" />,
              },
            ]}
          />
        </div>
      </Card>
    );
  }

  // ADMIN WORKSPACE ROUTES
  if (sectionSlug === 'registrations') {
    return (
      <DataTable
        data={applications}
        rowKey={(r) => r.id}
        searchPlaceholder="Search applications by name or code..."
        searchableText={(r) => `${r.fullName} ${r.referenceCode} ${r.email}`}
        columns={[
          {
            key: 'ref',
            header: 'Reference',
            render: (r) => <span className="font-mono-tabular text-xs text-[#173D35]">{r.referenceCode}</span>,
          },
          {
            key: 'name',
            header: 'Applicant',
            render: (r) => (
              <div>
                <p className="font-medium text-[#202923]">{r.fullName}</p>
                <p className="text-xs text-[#737B75]">{r.country} · {r.timeZone}</p>
              </div>
            ),
          },
          {
            key: 'batch',
            header: 'Requested Batch',
            render: (r) => (
              <span className="text-xs text-[#525D56]">
                {r.assignedBatchName ?? r.preferredBatchId}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
      />
    );
  }

  if (sectionSlug === 'batches') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {batches.map((b) => {
          const teacher = teachers.find((t) => t.id === b.leadTeacherId);
          return (
            <Card key={b.id}>
              <CardHeader
                title={b.name}
                subtitle={`${b.code} · ${b.timeZone}`}
                action={<StatusBadge status={b.status} />}
              />
              <div className="mt-4 space-y-2 text-xs text-[#525D56]">
                <p>Lead Teacher: {teacher?.fullName}</p>
                <p>Enrolled Students: <span className="font-mono-tabular">{b.studentCount}</span></p>
                <p>
                  Weekly Thathbeet:{' '}
                  <span className="font-medium text-[#202923]">
                    {b.weeklyThathbeetEnabled ? 'Active' : 'Disabled (no completed Mutoon)'}
                  </span>
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader
        title={navMeta.label}
        subtitle="Sabeelun Najaah Administration Module — Foundation Route"
      />
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <BookOpen className="w-3.5 h-3.5 text-[#173D35]" />
            <span>Batches</span>
          </div>
          <p className="text-xl font-semibold font-mono-tabular text-[#202923] mt-1">
            {batches.length}
          </p>
        </div>
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <CalendarDays className="w-3.5 h-3.5 text-[#173D35]" />
            <span>Schedule Entries</span>
          </div>
          <p className="text-xl font-semibold font-mono-tabular text-[#202923] mt-1">
            {schedules.length}
          </p>
        </div>
        <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <FileText className="w-3.5 h-3.5 text-[#173D35]" />
            <span>Active Submissions</span>
          </div>
          <p className="text-xl font-semibold font-mono-tabular text-[#202923] mt-1">
            {submissions.length}
          </p>
        </div>
      </div>
    </Card>
  );
}
