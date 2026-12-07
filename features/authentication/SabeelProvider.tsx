'use client';

import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  Announcement,
  AnnouncementCategory,
  ApplicationStatus,
  Assignment,
  AssignmentCategory,
  AudioSubmission,
  Batch,
  BatchScoringConfig,
  Course,
  Examination,
  ExaminationType,
  Lesson,
  LessonMaterial,
  MutoonBook,
  NotificationItem,
  PlatformSettings,
  RecitalGroup,
  RecitalParticipationStatus,
  RecitalSession,
  RegistrationApplication,
  ResultPublishStatus,
  ResultType,
  StudentProfile,
  StudentResultRecord,
  StudyScheduleEntry,
  SubmissionStatus,
  TeacherProfile,
  UserRole,
  WaitlistInterestRecord,
  WeeklyPortionPack,
  WeeklyResultRecord,
} from '@/types/domain';
import {
  computeResultTotals,
  workspaceService,
} from '@/services/api/workspaceService';
import {
  CreateApplicationInput,
  registrationService,
} from '@/services/api/registrationService';

interface SabeelContextValue {
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  activeStudentId: string;
  setActiveStudentId: (id: string) => void;
  activeStudent: StudentProfile;
  activeStudentBatch: Batch;
  activeTeacher: TeacherProfile;
  batches: Batch[];
  mutoon: MutoonBook[];
  courses: Course[];
  lessons: Lesson[];
  students: StudentProfile[];
  teachers: TeacherProfile[];
  assignments: Assignment[];
  submissions: AudioSubmission[];
  schedules: StudyScheduleEntry[];
  recitalGroups: RecitalGroup[];
  recitalSessions: RecitalSession[];
  examinations: Examination[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  applications: RegistrationApplication[];
  scoringConfigs: BatchScoringConfig[];
  studentResults: StudentResultRecord[];
  weeklyResults: WeeklyResultRecord[];
  platformSettings: PlatformSettings;
  enrollingBatches: Batch[];
  waitlistRequests: WaitlistInterestRecord[];
  weeklyPortions: WeeklyPortionPack[];
  completedLessonIds: string[];
  toggleLessonCompleted: (lessonId: string) => void;
  markWrittenExamSubmitted: (examId: string) => void;
  updateStudentProfileMock: (updates: { fullName: string; timeZone: string }) => void;
  submitApplication: (input: CreateApplicationInput) => RegistrationApplication;
  submitWaitlistMock: (params: {
    fullName: string;
    email: string;
    country: string;
    timeZone: string;
    preferredLevel: Batch['level'];
    notes?: string;
  }) => WaitlistInterestRecord;
  updateApplicationStatusMock: (params: {
    applicationId: string;
    status: ApplicationStatus;
    assignedBatchName?: string;
    reviewerNotes?: string;
  }) => void;
  submitAudioMock: (params: {
    assignmentId: string;
    durationSeconds: number;
    recordingSource: 'browser_mic' | 'audio_upload';
    audioUrl?: string;
    asDraft?: boolean;
  }) => void;
  reviewSubmissionMock: (params: {
    submissionId: string;
    status: Extract<
      SubmissionStatus,
      'pending_review' | 'accepted' | 'correction_needed' | 'resubmission_required'
    >;
    feedback: string;
  }) => void;
  createAssignmentMock: (params: {
    batchId: string;
    mutoonId: string;
    category: AssignmentCategory;
    title: string;
    portionLabel: string;
    arabicExcerpt: string;
    dueDate: string;
    weekNumber: number;
    assignedDate?: string;
    dayLabel?: string;
  }) => void;
  createScheduleEntryMock: (params: {
    batchId: string;
    weekNumber: number;
    date: string;
    dayLabel: string;
    submissionDeadline: string;
    dailyThathbeetPortion: string;
    newMemorizationPortion: string;
    weeklyThathbeetPortion: string | null;
    shaykhAudioTitle: string;
  }) => void;
  createRecitalGroupMock: (params: {
    batchId: string;
    name: string;
    teacherId: string;
    dayOfWeek: string;
    timeUtc: string;
    displaySchedule: string;
    timeZone: string;
    zoomMeetingLink: string;
  }) => void;
  createRecitalSessionMock: (params: {
    groupId: string;
    date: string;
    timeLabel: string;
    revisionMaterial: string;
    zoomLink: string;
    instructions?: string;
    maxRecitalMarks?: number;
  }) => void;
  updateRecitalSessionMock: (params: {
    sessionId: string;
    participationStatus: RecitalParticipationStatus;
    notes?: string;
    recitalMarksAwarded?: number;
  }) => void;
  createExaminationMock: (params: {
    batchId: string;
    mutoonId: string;
    title: string;
    type: ExaminationType;
    scheduledDate: string;
    timeSlot: string;
    zoomLink?: string;
    googleFormUrl?: string;
  }) => { ok: boolean; error?: string };
  gradeExaminationMock: (params: {
    examId: string;
    scoreLabel: string;
    teacherFeedback: string;
  }) => void;
  publishAnnouncementMock: (params: {
    title: string;
    body: string;
    category?: AnnouncementCategory;
    audience: 'all' | 'batch' | 'teachers';
    batchId?: string;
    priority: 'standard' | 'important';
    publishedAt?: string;
    expiresAt?: string;
    attachmentTitle?: string;
    attachmentUrl?: string;
    authorName?: string;
  }) => void;
  updateAnnouncementMock: (params: {
    id: string;
    title: string;
    body: string;
    category?: AnnouncementCategory;
    audience: 'all' | 'batch' | 'teachers';
    batchId?: string;
    priority: 'standard' | 'important';
    expiresAt?: string;
    attachmentTitle?: string;
    attachmentUrl?: string;
  }) => void;
  toggleArchiveAnnouncementMock: (id: string) => void;
  createBatchMock: (params: {
    code: string;
    name: string;
    arabicName: string;
    level: Batch['level'];
    startDate: string;
    timeZone: string;
    status: Batch['status'];
    leadTeacherId: string;
    currentMutoonId: string;
    completedMutoonIds: string[];
    weeklyThathbeetEnabled: boolean;
    weeklyThathbeetNote?: string;
    studyDays: string[];
    summary: string;
    audienceRestriction?: Batch['audienceRestriction'];
    registrationDeadline?: string;
    supervisors?: string;
    curriculumTexts?: string[];
  }) => void;
  updateBatchMock: (params: {
    batchId: string;
    name: string;
    level: Batch['level'];
    status: Batch['status'];
    timeZone: string;
    leadTeacherId: string;
    currentMutoonId: string;
    completedMutoonIds: string[];
    weeklyThathbeetEnabled: boolean;
    weeklyThathbeetNote?: string;
    audienceRestriction?: Batch['audienceRestriction'];
    registrationDeadline?: string;
    supervisors?: string;
  }) => void;
  setBatchStatusMock: (batchId: string, status: Batch['status']) => void;
  createStudentMock: (params: {
    fullName: string;
    email: string;
    batchId: string;
    recitalGroupId: string;
    timeZone: string;
  }) => void;
  updateStudentMock: (params: {
    studentId: string;
    batchId: string;
    recitalGroupId: string;
    status: StudentProfile['status'];
    timeZone: string;
  }) => void;
  createTeacherMock: (params: {
    fullName: string;
    title: string;
    email: string;
    assignedBatchIds: string[];
    timeZone: string;
    focusDisciplines: string[];
  }) => void;
  updateTeacherBatchesMock: (teacherId: string, assignedBatchIds: string[]) => void;
  createMutoonMock: (params: {
    title: string;
    arabicTitle: string;
    author: string;
    arabicAuthor: string;
    discipline: MutoonBook['discipline'];
    level: MutoonBook['level'];
    totalSections: number;
    totalLinesOrItems: number;
    summary: string;
    sampleArabicExcerpt: string;
  }) => void;
  createCourseMock: (params: {
    batchId: string;
    title: string;
    arabicTitle: string;
    mutoonId: string;
    teacherId: string;
    totalLessons: number;
  }) => void;
  addLessonMaterialMock: (params: {
    courseId: string;
    lessonTitle: string;
    lessonArabicTitle: string;
    assignedPortion: string;
    materialType: LessonMaterial['type'];
    materialTitle: string;
    arabicContent?: string;
    description?: string;
    pageReference?: string;
  }) => void;
  pushWeeklyPortionMock: (params: {
    batchId: string;
    courseId: string;
    weekNumber: number;
    title: string;
    portionLabel: string;
    photoUrl?: string;
    arabicTextSlide: string;
    englishBookHeading?: string;
    audioTitle: string;
    audioUrl?: string;
    audioDurationSeconds: number;
    explanationAudioTitle?: string;
    explanationAudioUrl?: string;
    explanationAudioDurationSeconds?: number;
    explanationNotes: string;
    bookPageReference?: string;
    authorName?: string;
  }) => void;
  updateBatchScoringConfigMock: (config: BatchScoringConfig) => void;
  upsertStudentResultMock: (params: {
    id?: string;
    studentId: string;
    batchId: string;
    courseId: string;
    mutoonTitle: string;
    resultType: ResultType;
    status: ResultPublishStatus;
    thathbeetMarks: number | null;
    newMemorizationMarks: number | null;
    liveRecitalMarks: number | null;
    liveRecitalSessionsAttended?: number;
    weeklyThathbeetMarks: number | null;
    writtenExamMarks: number | null;
    oralExamMarks: number | null;
    teacherRemarks?: string;
    authorName?: string;
  }) => void;
  publishBatchResultsMock: (batchId: string, courseId?: string) => number;
  upsertWeeklyResultMock: (params: {
    id?: string;
    studentId: string;
    batchId: string;
    courseId: string;
    mutoonTitle: string;
    weekNumber: number;
    weekLabel: string;
    status: ResultPublishStatus;
    dailyThathbeetScore: number;
    dailyThathbeetMax: number;
    newMemorizationScore: number;
    newMemorizationMax: number;
    weeklyThathbeetScore: number | null;
    weeklyThathbeetMax: number | null;
    liveRecitalScore: number;
    liveRecitalMax: number;
    recitalAttended: boolean;
    teacherFeedback: string;
  }) => void;
  publishBatchWeeklyResultsMock: (batchId: string, weekNumber?: number) => number;
  updatePlatformSettingsMock: (settings: PlatformSettings) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole) => void;
}

const SabeelContext = createContext<SabeelContextValue | null>(null);

export function SabeelProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => workspaceService.getInitialState(), []);

  const [activeRole, setActiveRole] = useState<UserRole>('student');
  const [activeStudentId, setActiveStudentId] = useState<string>('student-abdullah');
  const [batches, setBatches] = useState<Batch[]>(initial.batches);
  const [mutoon, setMutoon] = useState<MutoonBook[]>(initial.mutoon);
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [lessons, setLessons] = useState<Lesson[]>(initial.lessons);
  const [students, setStudents] = useState<StudentProfile[]>(initial.students);
  const [teachers, setTeachers] = useState<TeacherProfile[]>(initial.teachers);
  const [assignments, setAssignments] = useState<Assignment[]>(initial.assignments);
  const [submissions, setSubmissions] = useState<AudioSubmission[]>(initial.submissions);
  const [schedules, setSchedules] = useState<StudyScheduleEntry[]>(initial.schedules);
  const [recitalGroups, setRecitalGroups] = useState<RecitalGroup[]>(initial.recitalGroups);
  const [recitalSessions, setRecitalSessions] = useState<RecitalSession[]>(
    initial.recitalSessions
  );
  const [examinations, setExaminations] = useState<Examination[]>(initial.examinations);
  const [announcements, setAnnouncements] = useState<Announcement[]>(initial.announcements);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initial.notifications);
  const [scoringConfigs, setScoringConfigs] = useState<BatchScoringConfig[]>(
    initial.scoringConfigs
  );
  const [studentResults, setStudentResults] = useState<StudentResultRecord[]>(
    initial.studentResults
  );
  const [weeklyResults, setWeeklyResults] = useState<WeeklyResultRecord[]>(
    initial.weeklyResults
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    initial.platformSettings
  );
  const [waitlistRequests, setWaitlistRequests] = useState<WaitlistInterestRecord[]>(
    initial.waitlistRequests
  );
  const [weeklyPortions, setWeeklyPortions] = useState<WeeklyPortionPack[]>(
    initial.weeklyPortions
  );
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([
    'lesson-b03-08',
    'lesson-b03-usool-rev',
    'lesson-b04-02',
  ]);
  const [applications, setApplications] = useState<RegistrationApplication[]>(() =>
    registrationService.getInitialApplications()
  );

  const enrollingBatches = useMemo(
    () => batches.filter((b) => b.status === 'enrolling'),
    [batches]
  );

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) ?? students[0],
    [students, activeStudentId]
  );

  const activeStudentBatch = useMemo(
    () => batches.find((b) => b.id === activeStudent.batchId) ?? batches[0],
    [batches, activeStudent.batchId]
  );

  const activeTeacher = teachers[0];

  const getScoringConfig = (batchId: string): BatchScoringConfig =>
    scoringConfigs.find((c) => c.batchId === batchId) ?? {
      batchId,
      useThathbeet: true,
      maxThathbeet: 20,
      useNewMemorization: true,
      maxNewMemorization: 20,
      useLiveRecital: true,
      maxLiveRecital: 20,
      maxRecitalSessions: platformSettings.defaultMaxRecitalSessions,
      useWeeklyThathbeet: false,
      maxWeeklyThathbeet: 10,
      useWrittenExam: true,
      maxWrittenExam: 20,
      useOralExam: true,
      maxOralExam: 10,
      examPassPercentage: platformSettings.defaultExamPassPercentage,
    };

  const toggleLessonCompleted = (lessonId: string) => {
    setCompletedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const markWrittenExamSubmitted = (examId: string) => {
    setExaminations((prev) =>
      prev.map((exam) =>
        exam.id === examId ? { ...exam, submissionStatus: 'submitted' } : exam
      )
    );
  };

  const updateStudentProfileMock = (updates: { fullName: string; timeZone: string }) => {
    setStudents((prev) =>
      prev.map((st) =>
        st.id === activeStudent.id
          ? { ...st, fullName: updates.fullName, timeZone: updates.timeZone }
          : st
      )
    );
  };

  const submitApplication = (input: CreateApplicationInput): RegistrationApplication => {
    const matchedBatch = batches.find((b) => b.id === input.preferredBatchId);
    const created = registrationService.buildNewApplication({
      ...input,
      preferredBatchName: input.preferredBatchName ?? matchedBatch?.name,
    });
    setApplications((prev) => [created, ...prev]);
    return created;
  };

  const submitWaitlistMock = (params: {
    fullName: string;
    email: string;
    country: string;
    timeZone: string;
    preferredLevel: Batch['level'];
    notes?: string;
  }): WaitlistInterestRecord => {
    const created: WaitlistInterestRecord = {
      id: `wait-${Date.now()}`,
      ...params,
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setWaitlistRequests((prev) => [created, ...prev]);
    return created;
  };

  const updateApplicationStatusMock = ({
    applicationId,
    status,
    assignedBatchName,
    reviewerNotes,
  }: {
    applicationId: string;
    status: ApplicationStatus;
    assignedBatchName?: string;
    reviewerNotes?: string;
  }) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? {
              ...app,
              status,
              assignedBatchName: assignedBatchName ?? app.assignedBatchName,
              reviewerNotes: reviewerNotes ?? app.reviewerNotes,
            }
          : app
      )
    );
  };

  const submitAudioMock = ({
    assignmentId,
    durationSeconds,
    recordingSource,
    audioUrl,
    asDraft = false,
  }: {
    assignmentId: string;
    durationSeconds: number;
    recordingSource: 'browser_mic' | 'audio_upload';
    audioUrl?: string;
    asDraft?: boolean;
  }) => {
    const assignment = assignments.find((a) => a.id === assignmentId);
    const matn = mutoon.find((m) => m.id === assignment?.mutoonId);
    if (!assignment) return;

    const nextStatus: SubmissionStatus = asDraft ? 'draft' : 'submitted';
    const todayDateStr = new Date().toISOString().slice(0, 10);
    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');

    setSubmissions((prev) => {
      const existing = prev.find(
        (s) => s.assignmentId === assignmentId && s.studentId === activeStudent.id
      );
      if (existing) {
        return prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                status: nextStatus,
                durationSeconds,
                recordingSource,
                audioUrl: audioUrl ?? s.audioUrl,
                assignedDate: assignment.assignedDate,
                submissionDate: asDraft ? s.submissionDate ?? null : todayDateStr,
                submittedAt: asDraft ? s.submittedAt : nowLabel,
                attemptNumber: asDraft ? s.attemptNumber : s.attemptNumber + 1,
              }
            : s
        );
      }

      const created: AudioSubmission = {
        id: `sub-${Date.now()}`,
        assignmentId,
        studentId: activeStudent.id,
        batchId: activeStudent.batchId,
        category: assignment.category,
        mutoonTitle: matn?.title ?? 'Assigned Matn',
        portionLabel: assignment.portionLabel,
        status: nextStatus,
        durationSeconds,
        assignedDate: assignment.assignedDate,
        submissionDate: asDraft ? null : todayDateStr,
        submittedAt: asDraft ? null : nowLabel,
        reviewedAt: null,
        reviewerName: null,
        teacherFeedback: null,
        recordingSource,
        audioUrl,
        attemptNumber: asDraft ? 0 : 1,
      };
      return [created, ...prev];
    });
  };

  const reviewSubmissionMock = ({
    submissionId,
    status,
    feedback,
  }: {
    submissionId: string;
    status: Extract<
      SubmissionStatus,
      'pending_review' | 'accepted' | 'correction_needed' | 'resubmission_required'
    >;
    feedback: string;
  }) => {
    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');
    let reviewedSub: AudioSubmission | undefined;

    setSubmissions((prev) =>
      prev.map((s) => {
        if (s.id === submissionId) {
          const updated: AudioSubmission = {
            ...s,
            status,
            reviewedAt: nowLabel,
            reviewerName: activeTeacher.fullName,
            teacherFeedback: feedback,
          };
          reviewedSub = updated;
          return updated;
        }
        return s;
      })
    );

    if (reviewedSub) {
      const targetHref =
        reviewedSub.category === 'daily_thathbeet'
          ? '/student/daily-thathbeet'
          : reviewedSub.category === 'new_memorization'
          ? '/student/new-memorization'
          : '/student/weekly-thathbeet';

      const statusTitle =
        status === 'accepted'
          ? 'Audio submission accepted'
          : status === 'correction_needed'
          ? 'Correction requested by teacher'
          : status === 'resubmission_required'
          ? 'Resubmission required'
          : 'Submission marked in review';

      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: statusTitle,
          message: `${activeTeacher.fullName} reviewed ${reviewedSub?.portionLabel}: ${feedback}`,
          createdAt: nowLabel,
          read: false,
          href: targetHref,
        },
        ...prev,
      ]);
    }
  };

  const createAssignmentMock = ({
    batchId,
    mutoonId,
    category,
    title,
    portionLabel,
    arabicExcerpt,
    dueDate,
    weekNumber,
    assignedDate,
    dayLabel,
  }: {
    batchId: string;
    mutoonId: string;
    category: AssignmentCategory;
    title: string;
    portionLabel: string;
    arabicExcerpt: string;
    dueDate: string;
    weekNumber: number;
    assignedDate?: string;
    dayLabel?: string;
  }) => {
    const batch = batches.find((b) => b.id === batchId);
    const course = courses.find((c) => c.batchId === batchId);
    const lesson = lessons.find((l) => l.mutoonId === mutoonId);
    const resolvedAssignedDate = assignedDate || dueDate.slice(0, 10);
    const cadence = category === 'daily_thathbeet' ? 'daily' : 'weekly_once';

    const created: Assignment = {
      id: `assign-${Date.now()}`,
      batchId,
      courseId: course?.id ?? 'course-b03-arbaeen',
      mutoonId,
      lessonId: lesson?.id ?? 'lesson-b03-09',
      category,
      cadence,
      title,
      portionLabel,
      arabicExcerpt,
      assignedDate: resolvedAssignedDate,
      dayLabel:
        dayLabel ??
        (cadence === 'daily' ? resolvedAssignedDate : 'Submit once during Sun–Sat'),
      dueDate,
      timeZone: batch?.timeZone ?? 'Europe/London (UTC+0)',
      weekNumber,
      isConditionalWeekly: category === 'weekly_thathbeet',
    };
    setAssignments((prev) => [created, ...prev]);
  };

  const createScheduleEntryMock = ({
    batchId,
    weekNumber,
    date,
    dayLabel,
    submissionDeadline,
    dailyThathbeetPortion,
    newMemorizationPortion,
    weeklyThathbeetPortion,
    shaykhAudioTitle,
  }: {
    batchId: string;
    weekNumber: number;
    date: string;
    dayLabel: string;
    submissionDeadline: string;
    dailyThathbeetPortion: string;
    newMemorizationPortion: string;
    weeklyThathbeetPortion: string | null;
    shaykhAudioTitle: string;
  }) => {
    const batch = batches.find((b) => b.id === batchId);
    const course = courses.find((c) => c.batchId === batchId);
    const created: StudyScheduleEntry = {
      id: `sched-${Date.now()}`,
      batchId,
      courseId: course?.id ?? 'course-b03-arbaeen',
      weekNumber,
      date,
      dayLabel,
      timeZone: batch?.timeZone ?? 'Europe/London (UTC+0)',
      submissionDeadline,
      dailyThathbeetPortion,
      newMemorizationPortion,
      weeklyThathbeetPortion,
      shaykhAudioTitle,
    };
    setSchedules((prev) => [created, ...prev]);
  };

  const createRecitalGroupMock = ({
    batchId,
    name,
    teacherId,
    dayOfWeek,
    timeUtc,
    displaySchedule,
    timeZone,
    zoomMeetingLink,
  }: {
    batchId: string;
    name: string;
    teacherId: string;
    dayOfWeek: string;
    timeUtc: string;
    displaySchedule: string;
    timeZone: string;
    zoomMeetingLink: string;
  }) => {
    const created: RecitalGroup = {
      id: `rg-${Date.now()}`,
      batchId,
      name,
      teacherId,
      dayOfWeek,
      timeUtc,
      displaySchedule,
      timeZone,
      zoomMeetingLink,
      studentIds: [],
    };
    setRecitalGroups((prev) => [created, ...prev]);
  };

  const createRecitalSessionMock = ({
    groupId,
    date,
    timeLabel,
    revisionMaterial,
    zoomLink,
    instructions,
    maxRecitalMarks,
  }: {
    groupId: string;
    date: string;
    timeLabel: string;
    revisionMaterial: string;
    zoomLink: string;
    instructions?: string;
    maxRecitalMarks?: number;
  }) => {
    const group = recitalGroups.find((g) => g.id === groupId);
    if (!group) return;
    const created: RecitalSession = {
      id: `rec-${Date.now()}`,
      groupId,
      batchId: group.batchId,
      date,
      timeLabel,
      timeZone: group.timeZone,
      revisionMaterial,
      zoomLink,
      instructions,
      maxRecitalMarks: maxRecitalMarks ?? 2.5,
      participationStatus: 'scheduled',
    };
    setRecitalSessions((prev) => [created, ...prev]);
  };

  const updateRecitalSessionMock = ({
    sessionId,
    participationStatus,
    notes,
    recitalMarksAwarded,
  }: {
    sessionId: string;
    participationStatus: RecitalParticipationStatus;
    notes?: string;
    recitalMarksAwarded?: number;
  }) => {
    setRecitalSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              participationStatus,
              notes: notes !== undefined ? notes : s.notes,
              recitalMarksAwarded:
                recitalMarksAwarded !== undefined ? recitalMarksAwarded : s.recitalMarksAwarded,
            }
          : s
      )
    );
  };

  const createExaminationMock = ({
    batchId,
    mutoonId,
    title,
    type,
    scheduledDate,
    timeSlot,
    zoomLink,
    googleFormUrl,
  }: {
    batchId: string;
    mutoonId: string;
    title: string;
    type: ExaminationType;
    scheduledDate: string;
    timeSlot: string;
    zoomLink?: string;
    googleFormUrl?: string;
  }): { ok: boolean; error?: string } => {
    const batch = batches.find((b) => b.id === batchId);
    const check = workspaceService.validateExaminationCreation({
      batch,
      mutoonId,
      type,
      examinations,
    });
    if (!check.ok) {
      return check;
    }

    const created: Examination = {
      id: `exam-${Date.now()}`,
      batchId,
      mutoonId,
      title,
      type,
      scheduledDate,
      timeSlot,
      timeZone: batch?.timeZone ?? 'Europe/London (UTC+0)',
      zoomLink,
      googleFormUrl,
      availabilityStatus: type === 'written' ? 'open' : 'upcoming',
      submissionStatus: 'not_started',
    };
    setExaminations((prev) => [created, ...prev]);
    return { ok: true };
  };

  const gradeExaminationMock = ({
    examId,
    scoreLabel,
    teacherFeedback,
  }: {
    examId: string;
    scoreLabel: string;
    teacherFeedback: string;
  }) => {
    setExaminations((prev) =>
      prev.map((exam) =>
        exam.id === examId
          ? {
              ...exam,
              availabilityStatus: 'completed',
              submissionStatus: 'graded',
              scoreLabel,
              teacherFeedback,
            }
          : exam
      )
    );
  };

  const publishAnnouncementMock = ({
    title,
    body,
    category = 'general_notice',
    audience,
    batchId,
    priority,
    publishedAt,
    expiresAt,
    attachmentTitle,
    attachmentUrl,
    authorName,
  }: {
    title: string;
    body: string;
    category?: AnnouncementCategory;
    audience: 'all' | 'batch' | 'teachers';
    batchId?: string;
    priority: 'standard' | 'important';
    publishedAt?: string;
    expiresAt?: string;
    attachmentTitle?: string;
    attachmentUrl?: string;
    authorName?: string;
  }) => {
    const dateStr = publishedAt || new Date().toISOString().slice(0, 10);
    const created: Announcement = {
      id: `ann-${Date.now()}`,
      title,
      body,
      category,
      audience,
      batchId: audience === 'batch' ? batchId : undefined,
      publishedAt: dateStr,
      expiresAt: expiresAt || undefined,
      attachmentTitle: attachmentTitle || undefined,
      attachmentUrl: attachmentUrl || undefined,
      archived: false,
      authorName: authorName ?? activeTeacher.fullName,
      priority,
    };
    setAnnouncements((prev) => [created, ...prev]);

    if (audience !== 'teachers') {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: priority === 'important' ? `Important: ${title}` : title,
          message: body.slice(0, 110),
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          read: false,
          href: '/student/announcements',
        },
        ...prev,
      ]);
    }
  };

  const updateAnnouncementMock = ({
    id,
    title,
    body,
    category,
    audience,
    batchId,
    priority,
    expiresAt,
    attachmentTitle,
    attachmentUrl,
  }: {
    id: string;
    title: string;
    body: string;
    category?: AnnouncementCategory;
    audience: 'all' | 'batch' | 'teachers';
    batchId?: string;
    priority: 'standard' | 'important';
    expiresAt?: string;
    attachmentTitle?: string;
    attachmentUrl?: string;
  }) => {
    setAnnouncements((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              title,
              body,
              category: category ?? a.category,
              audience,
              batchId: audience === 'batch' ? batchId : undefined,
              priority,
              expiresAt: expiresAt || undefined,
              attachmentTitle: attachmentTitle || undefined,
              attachmentUrl: attachmentUrl || undefined,
            }
          : a
      )
    );
  };

  const toggleArchiveAnnouncementMock = (id: string) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, archived: !a.archived } : a))
    );
  };

  const createBatchMock = (params: {
    code: string;
    name: string;
    arabicName: string;
    level: Batch['level'];
    startDate: string;
    timeZone: string;
    status: Batch['status'];
    leadTeacherId: string;
    currentMutoonId: string;
    completedMutoonIds: string[];
    weeklyThathbeetEnabled: boolean;
    weeklyThathbeetNote?: string;
    studyDays: string[];
    summary: string;
    audienceRestriction?: Batch['audienceRestriction'];
    registrationDeadline?: string;
    supervisors?: string;
    curriculumTexts?: string[];
  }) => {
    const newId = `batch-${Date.now()}`;
    const created: Batch = {
      id: newId,
      programId: 'prog-sabeelun-najaah',
      studentCount: 0,
      ...params,
    };
    setBatches((prev) => [created, ...prev]);
    setScoringConfigs((prev) => [
      {
        batchId: newId,
        useThathbeet: true,
        maxThathbeet: 20,
        useNewMemorization: true,
        maxNewMemorization: 20,
        useLiveRecital: true,
        maxLiveRecital: 20,
        maxRecitalSessions: platformSettings.defaultMaxRecitalSessions,
        useWeeklyThathbeet: params.weeklyThathbeetEnabled && params.completedMutoonIds.length > 0,
        maxWeeklyThathbeet: 10,
        useWrittenExam: true,
        maxWrittenExam: 20,
        useOralExam: true,
        maxOralExam: 10,
        examPassPercentage: platformSettings.defaultExamPassPercentage,
      },
      ...prev,
    ]);
  };

  const updateBatchMock = ({
    batchId,
    name,
    level,
    status,
    timeZone,
    leadTeacherId,
    currentMutoonId,
    completedMutoonIds,
    weeklyThathbeetEnabled,
    weeklyThathbeetNote,
    audienceRestriction,
    registrationDeadline,
    supervisors,
  }: {
    batchId: string;
    name: string;
    level: Batch['level'];
    status: Batch['status'];
    timeZone: string;
    leadTeacherId: string;
    currentMutoonId: string;
    completedMutoonIds: string[];
    weeklyThathbeetEnabled: boolean;
    weeklyThathbeetNote?: string;
    audienceRestriction?: Batch['audienceRestriction'];
    registrationDeadline?: string;
    supervisors?: string;
  }) => {
    const effectiveWeekly = weeklyThathbeetEnabled && completedMutoonIds.length > 0;
    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId
          ? {
              ...b,
              name,
              level,
              status,
              timeZone,
              leadTeacherId,
              currentMutoonId,
              completedMutoonIds,
              weeklyThathbeetEnabled: effectiveWeekly,
              weeklyThathbeetNote: weeklyThathbeetNote ?? b.weeklyThathbeetNote,
              audienceRestriction: audienceRestriction ?? b.audienceRestriction,
              registrationDeadline: registrationDeadline ?? b.registrationDeadline,
              supervisors: supervisors ?? b.supervisors,
            }
          : b
      )
    );
    setScoringConfigs((prev) =>
      prev.map((c) =>
        c.batchId === batchId ? { ...c, useWeeklyThathbeet: effectiveWeekly } : c
      )
    );
  };

  const setBatchStatusMock = (batchId: string, status: Batch['status']) => {
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, status } : b))
    );
  };

  const createStudentMock = ({
    fullName,
    email,
    batchId,
    recitalGroupId,
    timeZone,
  }: {
    fullName: string;
    email: string;
    batchId: string;
    recitalGroupId: string;
    timeZone: string;
  }) => {
    const created: StudentProfile = {
      id: `student-${Date.now()}`,
      fullName,
      email,
      batchId,
      recitalGroupId,
      timeZone,
      enrolledAt: new Date().toISOString().slice(0, 10),
      status: 'active',
      dailyThathbeetStreak: 0,
      completedAssignments: 0,
      totalAssigned: 10,
    };
    setStudents((prev) => [created, ...prev]);
    setBatches((prev) =>
      prev.map((b) => (b.id === batchId ? { ...b, studentCount: b.studentCount + 1 } : b))
    );
  };

  const updateStudentMock = ({
    studentId,
    batchId,
    recitalGroupId,
    status,
    timeZone,
  }: {
    studentId: string;
    batchId: string;
    recitalGroupId: string;
    status: StudentProfile['status'];
    timeZone: string;
  }) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId ? { ...s, batchId, recitalGroupId, status, timeZone } : s
      )
    );
  };

  const createTeacherMock = (params: {
    fullName: string;
    title: string;
    email: string;
    assignedBatchIds: string[];
    timeZone: string;
    focusDisciplines: string[];
  }) => {
    const created: TeacherProfile = {
      id: `teacher-${Date.now()}`,
      ...params,
    };
    setTeachers((prev) => [created, ...prev]);
  };

  const updateTeacherBatchesMock = (teacherId: string, assignedBatchIds: string[]) => {
    setTeachers((prev) =>
      prev.map((t) => (t.id === teacherId ? { ...t, assignedBatchIds } : t))
    );
  };

  const createMutoonMock = (params: {
    title: string;
    arabicTitle: string;
    author: string;
    arabicAuthor: string;
    discipline: MutoonBook['discipline'];
    level: MutoonBook['level'];
    totalSections: number;
    totalLinesOrItems: number;
    summary: string;
    sampleArabicExcerpt: string;
  }) => {
    const created: MutoonBook = {
      id: `matn-${Date.now()}`,
      ...params,
    };
    setMutoon((prev) => [created, ...prev]);
  };

  const createCourseMock = (params: {
    batchId: string;
    title: string;
    arabicTitle: string;
    mutoonId: string;
    teacherId: string;
    totalLessons: number;
  }) => {
    const created: Course = {
      id: `course-${Date.now()}`,
      status: 'active',
      progressPercent: 0,
      completedLessons: 0,
      ...params,
    };
    setCourses((prev) => [created, ...prev]);
  };

  const addLessonMaterialMock = ({
    courseId,
    lessonTitle,
    lessonArabicTitle,
    assignedPortion,
    materialType,
    materialTitle,
    arabicContent,
    description,
    pageReference,
  }: {
    courseId: string;
    lessonTitle: string;
    lessonArabicTitle: string;
    assignedPortion: string;
    materialType: LessonMaterial['type'];
    materialTitle: string;
    arabicContent?: string;
    description?: string;
    pageReference?: string;
  }) => {
    const course = courses.find((c) => c.id === courseId);
    const lessonId = `lesson-${Date.now()}`;
    const newMaterial: LessonMaterial = {
      id: `mat-${Date.now()}`,
      lessonId,
      type: materialType,
      title: materialTitle,
      arabicContent: materialType === 'arabic_text' ? arabicContent : undefined,
      description,
      pageReference,
      durationSeconds:
        materialType === 'shaykh_audio' ? 900 : materialType === 'metn_audio' ? 120 : undefined,
      fileSizeLabel: materialType === 'pdf' ? '1.2 MB PDF' : undefined,
    };
    const newLesson: Lesson = {
      id: lessonId,
      courseId,
      mutoonId: course?.mutoonId ?? mutoon[0]?.id ?? 'matn-usool-thalaathah',
      order: lessons.filter((l) => l.courseId === courseId).length + 1,
      title: lessonTitle,
      arabicTitle: lessonArabicTitle,
      assignedPortion,
      materials: [newMaterial],
    };
    setLessons((prev) => [newLesson, ...prev]);
  };

  const pushWeeklyPortionMock = ({
    batchId,
    courseId,
    weekNumber,
    title,
    portionLabel,
    photoUrl,
    arabicTextSlide,
    englishBookHeading,
    audioTitle,
    audioUrl,
    audioDurationSeconds,
    explanationAudioTitle,
    explanationAudioUrl,
    explanationAudioDurationSeconds,
    explanationNotes,
    bookPageReference,
    authorName,
  }: {
    batchId: string;
    courseId: string;
    weekNumber: number;
    title: string;
    portionLabel: string;
    photoUrl?: string;
    arabicTextSlide: string;
    englishBookHeading?: string;
    audioTitle: string;
    audioUrl?: string;
    audioDurationSeconds: number;
    explanationAudioTitle?: string;
    explanationAudioUrl?: string;
    explanationAudioDurationSeconds?: number;
    explanationNotes: string;
    bookPageReference?: string;
    authorName?: string;
  }) => {
    const course = courses.find((c) => c.id === courseId);
    const batch = batches.find((b) => b.id === batchId);
    const matn = mutoon.find((m) => m.id === (course?.mutoonId ?? batch?.currentMutoonId));
    const today = new Date().toISOString().slice(0, 10);
    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');

    const created: WeeklyPortionPack = {
      id: `wpack-${Date.now()}`,
      batchId,
      courseId,
      mutoonId: course?.mutoonId ?? batch?.currentMutoonId ?? mutoon[0]?.id ?? 'matn-usool-thalaathah',
      weekNumber,
      title,
      portionLabel,
      publishedAt: today,
      teacherName: authorName ?? activeTeacher.fullName,
      photoUrl,
      arabicTextSlide,
      englishBookHeading: englishBookHeading || matn?.title.toUpperCase(),
      audioTitle,
      audioUrl,
      audioDurationSeconds,
      explanationAudioTitle,
      explanationAudioUrl,
      explanationAudioDurationSeconds,
      explanationNotes,
      bookPageReference,
    };

    setWeeklyPortions((prev) => [created, ...prev]);

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        recipientRole: 'student',
        title: `Week ${weekNumber} Portion Pack Pushed`,
        message: `${created.teacherName} pushed portion photo, audio, and explanation for ${portionLabel}.`,
        createdAt: nowLabel,
        read: false,
        href: '/student/materials',
      },
      ...prev,
    ]);
  };

  const updateBatchScoringConfigMock = (config: BatchScoringConfig) => {
    setScoringConfigs((prev) => {
      const exists = prev.some((c) => c.batchId === config.batchId);
      if (exists) {
        return prev.map((c) => (c.batchId === config.batchId ? config : c));
      }
      return [config, ...prev];
    });
  };

  const upsertStudentResultMock = (params: {
    id?: string;
    studentId: string;
    batchId: string;
    courseId: string;
    mutoonTitle: string;
    resultType: ResultType;
    status: ResultPublishStatus;
    thathbeetMarks: number | null;
    newMemorizationMarks: number | null;
    liveRecitalMarks: number | null;
    liveRecitalSessionsAttended?: number;
    weeklyThathbeetMarks: number | null;
    writtenExamMarks: number | null;
    oralExamMarks: number | null;
    teacherRemarks?: string;
    authorName?: string;
  }) => {
    const config = getScoringConfig(params.batchId);
    const computed = computeResultTotals({
      config,
      thathbeetMarks: params.thathbeetMarks,
      newMemorizationMarks: params.newMemorizationMarks,
      liveRecitalMarks: params.liveRecitalMarks,
      weeklyThathbeetMarks: config.useWeeklyThathbeet ? params.weeklyThathbeetMarks : null,
      writtenExamMarks: params.writtenExamMarks,
      oralExamMarks: params.oralExamMarks,
    });
    const today = new Date().toISOString().slice(0, 10);

    const record: StudentResultRecord = {
      id: params.id ?? `res-${Date.now()}`,
      studentId: params.studentId,
      batchId: params.batchId,
      courseId: params.courseId,
      mutoonTitle: params.mutoonTitle,
      resultType: params.resultType,
      status: params.status,
      thathbeetMarks: config.useThathbeet ? params.thathbeetMarks : null,
      newMemorizationMarks: config.useNewMemorization ? params.newMemorizationMarks : null,
      liveRecitalMarks: config.useLiveRecital ? params.liveRecitalMarks : null,
      liveRecitalSessionsAttended: params.liveRecitalSessionsAttended,
      weeklyThathbeetMarks: config.useWeeklyThathbeet ? params.weeklyThathbeetMarks : null,
      writtenExamMarks: config.useWrittenExam ? params.writtenExamMarks : null,
      oralExamMarks: config.useOralExam ? params.oralExamMarks : null,
      ...computed,
      publishedAt: params.status === 'published' ? today : null,
      updatedAt: today,
      publishedBy: params.authorName ?? activeTeacher.fullName,
      teacherRemarks: params.teacherRemarks,
    };

    setStudentResults((prev) => {
      const exists = prev.some((r) => r.id === record.id);
      if (exists) {
        return prev.map((r) => (r.id === record.id ? record : r));
      }
      return [record, ...prev];
    });
  };

  const publishBatchResultsMock = (batchId: string, courseId?: string): number => {
    const today = new Date().toISOString().slice(0, 10);
    let count = 0;
    setStudentResults((prev) =>
      prev.map((r) => {
        if (
          r.batchId === batchId &&
          r.status === 'draft' &&
          (!courseId || r.courseId === courseId)
        ) {
          count += 1;
          return {
            ...r,
            status: 'published',
            publishedAt: today,
            updatedAt: today,
          };
        }
        return r;
      })
    );
    if (count > 0) {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: 'Course Results Published',
          message: 'New private assessment or final results are available in My Results.',
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          read: false,
          href: '/student/results',
        },
        ...prev,
      ]);
    }
    return count;
  };

  const upsertWeeklyResultMock = (params: {
    id?: string;
    studentId: string;
    batchId: string;
    courseId: string;
    mutoonTitle: string;
    weekNumber: number;
    weekLabel: string;
    status: ResultPublishStatus;
    dailyThathbeetScore: number;
    dailyThathbeetMax: number;
    newMemorizationScore: number;
    newMemorizationMax: number;
    weeklyThathbeetScore: number | null;
    weeklyThathbeetMax: number | null;
    liveRecitalScore: number;
    liveRecitalMax: number;
    recitalAttended: boolean;
    teacherFeedback: string;
  }) => {
    const today = new Date().toISOString().slice(0, 10);
    const weeklyTotal = Number(
      (
        params.dailyThathbeetScore +
        params.newMemorizationScore +
        (params.weeklyThathbeetScore ?? 0) +
        params.liveRecitalScore
      ).toFixed(2)
    );
    const weeklyMax = Number(
      (
        params.dailyThathbeetMax +
        params.newMemorizationMax +
        (params.weeklyThathbeetMax ?? 0) +
        params.liveRecitalMax
      ).toFixed(2)
    );

    const record: WeeklyResultRecord = {
      id: params.id ?? `wres-${Date.now()}`,
      studentId: params.studentId,
      batchId: params.batchId,
      courseId: params.courseId,
      mutoonTitle: params.mutoonTitle,
      weekNumber: params.weekNumber,
      weekLabel: params.weekLabel,
      status: params.status,
      dailyThathbeetScore: params.dailyThathbeetScore,
      dailyThathbeetMax: params.dailyThathbeetMax,
      newMemorizationScore: params.newMemorizationScore,
      newMemorizationMax: params.newMemorizationMax,
      weeklyThathbeetScore: params.weeklyThathbeetScore,
      weeklyThathbeetMax: params.weeklyThathbeetMax,
      liveRecitalScore: params.liveRecitalScore,
      liveRecitalMax: params.liveRecitalMax,
      recitalAttended: params.recitalAttended,
      weeklyTotal,
      weeklyMax,
      teacherFeedback: params.teacherFeedback,
      publishedAt: params.status === 'published' ? today : null,
    };

    setWeeklyResults((prev) => {
      const exists = prev.some((w) => w.id === record.id);
      if (exists) {
        return prev.map((w) => (w.id === record.id ? record : w));
      }
      return [record, ...prev];
    });
  };

  const publishBatchWeeklyResultsMock = (batchId: string, weekNumber?: number): number => {
    const today = new Date().toISOString().slice(0, 10);
    let count = 0;
    setWeeklyResults((prev) =>
      prev.map((w) => {
        if (
          w.batchId === batchId &&
          w.status === 'draft' &&
          (weekNumber === undefined || w.weekNumber === weekNumber)
        ) {
          count += 1;
          return { ...w, status: 'published', publishedAt: today };
        }
        return w;
      })
    );
    if (count > 0) {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          recipientRole: 'student',
          title: 'Weekly Results Published',
          message: 'Your weekly Thathbeet, memorization, and recital marks are ready.',
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          read: false,
          href: '/student/weekly-results',
        },
        ...prev,
      ]);
    }
    return count;
  };

  const updatePlatformSettingsMock = (settings: PlatformSettings) => {
    setPlatformSettings(settings);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = (role: UserRole) => {
    setNotifications((prev) =>
      prev.map((n) => (n.recipientRole === role ? { ...n, read: true } : n))
    );
  };

  return (
    <SabeelContext.Provider
      value={{
        activeRole,
        setActiveRole,
        activeStudentId,
        setActiveStudentId,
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
        recitalGroups,
        recitalSessions,
        examinations,
        announcements,
        notifications,
        applications,
        scoringConfigs,
        studentResults,
        weeklyResults,
        platformSettings,
        enrollingBatches,
        waitlistRequests,
        weeklyPortions,
        completedLessonIds,
        toggleLessonCompleted,
        markWrittenExamSubmitted,
        updateStudentProfileMock,
        submitApplication,
        submitWaitlistMock,
        updateApplicationStatusMock,
        submitAudioMock,
        reviewSubmissionMock,
        createAssignmentMock,
        createScheduleEntryMock,
        createRecitalGroupMock,
        createRecitalSessionMock,
        updateRecitalSessionMock,
        createExaminationMock,
        gradeExaminationMock,
        publishAnnouncementMock,
        updateAnnouncementMock,
        toggleArchiveAnnouncementMock,
        createBatchMock,
        updateBatchMock,
        setBatchStatusMock,
        createStudentMock,
        updateStudentMock,
        createTeacherMock,
        updateTeacherBatchesMock,
        createMutoonMock,
        createCourseMock,
        addLessonMaterialMock,
        pushWeeklyPortionMock,
        updateBatchScoringConfigMock,
        upsertStudentResultMock,
        publishBatchResultsMock,
        upsertWeeklyResultMock,
        publishBatchWeeklyResultsMock,
        updatePlatformSettingsMock,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </SabeelContext.Provider>
  );
}

export function useSabeel() {
  const ctx = useContext(SabeelContext);
  if (!ctx) {
    throw new Error('useSabeel must be used within SabeelProvider');
  }
  return ctx;
}
