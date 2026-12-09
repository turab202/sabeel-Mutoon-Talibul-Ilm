export type UserRole = 'student' | 'teacher' | 'admin';

export type AssignmentCategory =
  | 'daily_thathbeet'
  | 'new_memorization'
  | 'weekly_thathbeet';

/**
 * DB-persisted values are 'not_submitted' and 'submitted' only.
 * The additional statuses below ('draft', 'pending_review', 'accepted',
 * 'correction_needed', 'resubmission_required') exist in the frontend demo
 * mock layer and are not written to the database. They will be reconciled
 * when the teacher review dashboard is integrated in Phase 3.
 */
export type SubmissionStatus =
  | 'not_submitted'
  | 'draft'
  | 'submitted'
  | 'pending_review'
  | 'accepted'
  | 'correction_needed'
  | 'resubmission_required';

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'interview_scheduled'
  | 'accepted'
  | 'waitlisted'
  | 'declined';

export type ExaminationType = 'oral' | 'written';

export type RecitalParticipationStatus =
  | 'scheduled'
  | 'attended'
  | 'absent'
  | 'excused';

export interface Program {
  id: string;
  name: string;
  arabicName: string;
  description: string;
  activeBatchCount: number;
}

export interface MutoonBook {
  id: string;
  title: string;
  arabicTitle: string;
  author: string;
  arabicAuthor: string;
  discipline: 'Aqeedah' | 'Hadith' | 'Fiqh' | 'Nahw' | 'Mustalah' | 'Adab';
  level: 'Foundational' | 'Intermediate' | 'Advanced';
  totalSections: number;
  totalLinesOrItems: number;
  summary: string;
  sampleArabicExcerpt: string;
}

export interface Course {
  id: string;
  batchId: string;
  title: string;
  arabicTitle: string;
  mutoonId: string;
  teacherId: string;
  status: 'active' | 'completed' | 'upcoming';
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
}

export interface LessonMaterial {
  id: string;
  lessonId: string;
  type: 'arabic_text' | 'pdf' | 'book_photo' | 'metn_audio' | 'shaykh_audio' | 'resource_note';
  title: string;
  description?: string;
  arabicContent?: string;
  durationSeconds?: number;
  fileSizeLabel?: string;
  pageReference?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  mutoonId: string;
  order: number;
  title: string;
  arabicTitle: string;
  assignedPortion: string;
  materials: LessonMaterial[];
}

export interface WeeklyPortionPack {
  id: string;
  batchId: string;
  courseId: string;
  mutoonId: string;
  weekNumber: number;
  title: string;
  portionLabel: string;
  publishedAt: string;
  teacherName: string;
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
}

export interface Batch {
  id: string;
  code: string;
  name: string;
  arabicName: string;
  programId: string;
  level: 'Foundational' | 'Intermediate' | 'Advanced';
  startDate: string;
  timeZone: string;
  status: 'active' | 'enrolling' | 'completed';
  leadTeacherId: string;
  studentCount: number;
  currentMutoonId: string;
  completedMutoonIds: string[];
  weeklyThathbeetEnabled: boolean;
  weeklyThathbeetNote?: string;
  studyDays: string[];
  summary: string;
  audienceRestriction?: 'sisters_only' | 'brothers_only' | 'open';
  registrationDeadline?: string;
  supervisors?: string;
  curriculumTexts?: string[];
  recitalSlotOptions?: { value: string; label: string; schedule: string }[];
}

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  batchId: string;
  recitalGroupId: string;
  timeZone: string;
  enrolledAt: string;
  status: 'active' | 'on_leave';
  dailyThathbeetStreak: number;
  completedAssignments: number;
  totalAssigned: number;
}

export interface TeacherProfile {
  id: string;
  fullName: string;
  title: string;
  email: string;
  assignedBatchIds: string[];
  timeZone: string;
  focusDisciplines: string[];
}

export interface Assignment {
  id: string;
  batchId: string;
  courseId: string;
  mutoonId: string;
  lessonId: string;
  category: AssignmentCategory;
  cadence: 'daily' | 'weekly_once';
  title: string;
  portionLabel: string;
  arabicExcerpt: string;
  assignedDate: string;
  dayLabel?: string;
  weekStartDate?: string;
  weekEndDate?: string;
  dueDate: string;
  timeZone: string;
  weekNumber: number;
  isConditionalWeekly?: boolean;
}

export interface AudioSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  batchId: string;
  category: AssignmentCategory;
  mutoonTitle: string;
  portionLabel: string;
  status: SubmissionStatus;
  durationSeconds: number;
  assignedDate?: string;
  submissionDate?: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewerName: string | null;
  teacherFeedback: string | null;
  recordingSource: 'browser_mic' | 'audio_upload' | 'none';
  audioUrl?: string;
  attemptNumber: number;
}

export interface StudyScheduleEntry {
  id: string;
  batchId: string;
  courseId: string;
  weekNumber: number;
  date: string;
  dayLabel: string;
  timeZone: string;
  submissionDeadline: string;
  dailyThathbeetPortion: string;
  newMemorizationPortion: string;
  weeklyThathbeetPortion: string | null;
  shaykhAudioTitle: string;
}

export interface RecitalGroup {
  id: string;
  batchId: string;
  name: string;
  teacherId: string;
  dayOfWeek: string;
  timeUtc: string;
  displaySchedule: string;
  timeZone: string;
  zoomMeetingLink: string;
  studentIds: string[];
}

export interface RecitalSession {
  id: string;
  groupId: string;
  batchId: string;
  date: string;
  timeLabel: string;
  timeZone: string;
  revisionMaterial: string;
  zoomLink: string;
  instructions?: string;
  recitalMarksAwarded?: number;
  maxRecitalMarks?: number;
  participationStatus: RecitalParticipationStatus;
  notes?: string;
}

export interface Examination {
  id: string;
  batchId: string;
  mutoonId: string;
  title: string;
  type: ExaminationType;
  scheduledDate: string;
  timeSlot: string;
  timeZone: string;
  zoomLink?: string;
  googleFormUrl?: string;
  availabilityStatus: 'upcoming' | 'open' | 'completed';
  submissionStatus: 'not_started' | 'submitted' | 'graded';
  scoreLabel?: string;
  teacherFeedback?: string;
}

export type AnnouncementCategory =
  | 'general_notice'
  | 'weekly_schedule'
  | 'results_published'
  | 'exam_announcement'
  | 'live_recital_notice'
  | 'mutoon_update'
  | 'other';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category?: AnnouncementCategory;
  audience: 'all' | 'batch' | 'teachers';
  batchId?: string;
  publishedAt: string;
  expiresAt?: string;
  attachmentTitle?: string;
  attachmentUrl?: string;
  archived?: boolean;
  authorName: string;
  priority: 'standard' | 'important';
}

export interface NotificationItem {
  id: string;
  recipientRole: UserRole;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  href: string;
}

export interface RegistrationApplication {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  phone: string;
  age?: string;
  gender?: 'female' | 'male';
  nationality?: string;
  country: string;
  timeZone: string;
  preferredBatchId: string;
  recitalGroupPreference?: string;
  arabicReadingLevel: 'fluent_with_harakaat' | 'intermediate' | 'beginner';
  priorMutoonExperience: string;
  motivation?: string;
  weeklyCommitmentHours: string;
  agreedExpectations?: boolean;
  agreedPrivacyCovenant?: boolean;
  status: ApplicationStatus;
  submittedAt: string;
  assignedBatchName?: string;
  reviewerNotes?: string;
}

export interface WaitlistInterestRecord {
  id: string;
  fullName: string;
  email: string;
  country: string;
  timeZone: string;
  preferredLevel: Batch['level'];
  notes?: string;
  submittedAt: string;
}

export interface BatchScoringConfig {
  batchId: string;
  useThathbeet: boolean;
  maxThathbeet: number;
  useNewMemorization: boolean;
  maxNewMemorization: number;
  useLiveRecital: boolean;
  maxLiveRecital: number;
  maxRecitalSessions: number;
  useWeeklyThathbeet: boolean;
  maxWeeklyThathbeet: number;
  useWrittenExam: boolean;
  maxWrittenExam: number;
  useOralExam: boolean;
  maxOralExam: number;
  examPassPercentage: number;
}

export type ResultType = 'weekly_result' | 'assessment_result' | 'final_result';
export type ResultPublishStatus = 'draft' | 'published';

export interface StudentResultRecord {
  id: string;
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
  totalMarks: number;
  maxTotalMarks: number;
  combinedExamScore: number | null;
  maxCombinedExamScore: number;
  examPercentage: number | null;
  examPassStatus: 'pass' | 'fail' | 'not_applicable';
  publishedAt: string | null;
  updatedAt: string;
  publishedBy: string;
  teacherRemarks?: string;
}

export interface WeeklyResultRecord {
  id: string;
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
  weeklyTotal: number;
  weeklyMax: number;
  teacherFeedback: string;
  publishedAt: string | null;
}

export interface PlatformSettings {
  programName: string;
  defaultExamPassPercentage: number;
  defaultMaxRecitalSessions: number;
  allowStudentAudioUpload: boolean;
  requirePrivacyAcknowledgment: boolean;
}
