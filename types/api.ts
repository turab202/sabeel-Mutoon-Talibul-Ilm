// Response-mirroring types for the real API routes (app/api/**).
// Success bodies are raw payloads (ok(data) => the JSON body IS data); errors
// are `{ error: string }` and are normalized by lib/api-client.ts.
// These intentionally mirror DB row picks — NOT types/domain.ts mock shapes.
// Postgres `numeric` columns arrive JSON-stringified ("18.5"); those fields
// are typed `ApiMark` (string | number) and coerced with `num()`.

export type { AuthUser } from '@/lib/auth-store';
import type { OnboardingFormConfiguration } from '@/lib/registration-config';

/** Coerces stringified numeric columns (marks/scores/maxes) to a number. */
export function num(v: string | number | null | undefined): number {
  return v === null || v === undefined ? 0 : Number(v);
}

type ApiMark = string | number;
type ApiMarkOrNull = ApiMark | null;

export type ApiAssignmentCategory = 'daily_thathbeet' | 'new_memorization' | 'weekly_thathbeet';

// ── Batches & scoring ───────────────────────────────────────────────────────

export interface ApiBatch {
  id: string;
  programId: string;
  code: string;
  name: string;
  arabicName: string;
  level: string;
  startDate: string;
  timeZone: string;
  status: 'active' | 'enrolling' | 'completed' | 'archived';
  registrationOpen?: boolean;
  leadTeacherId: string | null;
  currentMutoonId: string | null;
  weeklyThathbeetOverride: 'inherit' | 'enabled' | 'disabled';
  weeklyThathbeetNote: string | null;
  studyDays: string[];
  summary: string;
  audienceRestriction: string | null;
  registrationDeadline: string | null;
  supervisors: string | null;
  curriculumTexts: string[] | null;
  recitalSlotOptions: unknown;
  bannerImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/student/batch — computed weekly-thathbeet flag, no student counts. */
export interface ApiStudentBatch {
  id: string;
  code: string;
  name: string;
  arabicName: string;
  status: string;
  timeZone: string;
  currentMutoonId: string | null;
  weeklyThathbeetEnabled: boolean;
  weeklyThathbeetNote: string | null;
  studyDays: string[];
  summary: string;
  leadTeacherId: string | null;
}

/** batch_scoring_configs row (numeric maxes arrive as strings). */
export interface ApiScoringConfig {
  batchId: string;
  useThathbeet: boolean;
  maxThathbeet: ApiMark;
  useNewMemorization: boolean;
  maxNewMemorization: ApiMark;
  useLiveRecital: boolean;
  maxLiveRecital: ApiMark;
  maxRecitalSessions: number;
  recitalCalculationMethod: 'sum' | 'average' | 'convert_to_fixed';
  recitalConvertTarget: ApiMarkOrNull;
  useWeeklyThathbeet: boolean;
  maxWeeklyThathbeet: ApiMark;
  useWrittenExam: boolean;
  maxWrittenExam: ApiMark;
  useOralExam: boolean;
  maxOralExam: ApiMark;
  examPassPercentage: number;
  updatedAt: string;
}

/** GET /api/teacher/batches — batch rows with their embedded scoring config. */
export type ApiBatchWithScoring = ApiBatch & {
  scoringConfig: ApiScoringConfig | null;
  studentCount: number;
};

// ── Assignments, schedules, portions ─────────────────────────────────────────

export interface ApiAssignment {
  id: string;
  batchId: string;
  courseId: string;
  mutoonId: string;
  lessonId: string | null;
  weeklyPortionId: string | null;
  category: ApiAssignmentCategory;
  source: 'weekly_portion' | 'teacher_created';
  cadence: 'daily' | 'weekly_once';
  title: string;
  portionLabel: string;
  arabicExcerpt: string;
  assignedDate: string;
  dayLabel: string | null;
  weekStartDate: string | null;
  weekEndDate: string | null;
  dueDate: string;
  weekNumber: number;
  createdBy: string | null;
  createdAt: string;
}

/** GET /api/student/assignments — assignment rows + per-student submissionStatus + slide photo. */
export type ApiStudentAssignment = ApiAssignment & {
  submissionStatus: 'not_submitted' | 'submitted';
  slidePhotoUrl: string | null;
  englishBookHeading: string | null;
};

export interface ApiScheduleEntry {
  id: string;
  batchId: string;
  courseId: string;
  weeklyThathbeetCourseId: string | null;
  weekNumber: number;
  date: string;
  dayLabel: string;
  submissionDeadline: string;
  dailyThathbeetPortion: string;
  newMemorizationPortion: string;
  weeklyThathbeetPortion: string | null;
  shaykhAudioTitle: string;
  createdAt: string;
}

/** weekly_portion_packs row. */
export interface ApiWeeklyPortionRow {
  id: string;
  batchId: string;
  courseId: string;
  mutoonId: string;
  weekNumber: number;
  title: string;
  portionLabel: string;
  publishedAt: string;
  teacherName: string;
  photoStorageKey: string | null;
  arabicTextSlide: string;
  englishBookHeading: string | null;
  audioTitle: string;
  audioStorageKey: string | null;
  audioDurationSeconds: number;
  explanationAudioTitle: string | null;
  explanationAudioStorageKey: string | null;
  explanationAudioUrl: string | null;
  explanationAudioDurationSeconds: number | null;
  explanationNotes: string;
  bookPageReference: string | null;
  bookPdfStorageKey: string | null;
  createdAt: string;
  /** Embedded linked assignment row for edit prefill (admin GET only). */
  assignment?: ApiAssignment | null;
}

// ── Submissions ──────────────────────────────────────────────────────────────

/** audio_submissions row (mark is a stringified numeric; no teacherFeedback). */
export interface ApiSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  batchId: string;
  category: ApiAssignmentCategory;
  mutoonTitle: string;
  portionLabel: string;
  status: 'not_submitted' | 'submitted';
  durationSeconds: number;
  assignedDate: string | null;
  submissionDate: string | null;
  submittedAt: string | null;
  recordingSource: 'browser_mic' | 'audio_upload' | 'none';
  audioStorageKey: string | null;
  audioDeletedAt: string | null;
  attemptNumber: number;
  mark: ApiMark;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/teacher/submissions — submission rows enriched with student name and batch code. */
export interface ApiTeacherSubmissionRow {
  id: string;
  studentId: string;
  studentFullName: string;
  batchId: string;
  batchCode: string;
  assignmentId: string | null;
  category: ApiAssignmentCategory;
  mutoonTitle: string;
  portionLabel: string;
  status: 'not_submitted' | 'draft' | 'submitted' | 'pending_review' | 'accepted';
  assignedDate: string | null;
  submissionDate: string | null;
  submittedAt: string | null;
  durationSeconds: number;
  attemptNumber: number;
}

/** GET /api/admin/submissions — count-only aggregate per batch. */
export interface ApiSubmissionCountRow {
  batchId: string;
  batchCode: string;
  totalSubmissions: number;
  submittedCount: number;
  notSubmittedCount: number;
  byCategory: Record<ApiAssignmentCategory, { submitted: number; notSubmitted: number }>;
}

// ── Recitals ─────────────────────────────────────────────────────────────────

export interface ApiRecitalGroupRow {
  id: string;
  batchId: string;
  name: string;
  teacherId: string | null;
  dayOfWeek: string;
  timeUtc: string;
  displaySchedule: string;
  timeZone: string;
  zoomMeetingLink: string;
  createdAt: string;
}

export interface ApiRecitalSessionRow {
  id: string;
  groupId: string;
  batchId: string;
  date: string;
  timeLabel: string;
  revisionMaterial: string;
  zoomLink: string;
  instructions: string | null;
  maxRecitalMarks: ApiMark;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/student/recitals — sessions joined with the student's attendance. */
export interface ApiStudentRecitalRow {
  sessionId: string;
  date: string;
  timeLabel: string;
  revisionMaterial: string;
  zoomLink: string;
  instructions: string | null;
  participationStatus: 'participated' | 'absent' | null;
  /** UTC time string for the recital group e.g. "15:30" or "8:30 PM UTC" */
  timeUtc: string;
  /** IANA/display timezone of the group e.g. "Asia/Karachi (PKT UTC+5)" */
  groupTimeZone: string;
  /** Day of week the group meets e.g. "Saturday" */
  dayOfWeek: string;
}

// ── Examinations ─────────────────────────────────────────────────────────────

export interface ApiExaminationRow {
  id: string;
  batchId: string;
  mutoonId: string;
  title: string;
  description?: string | null;
  instructions?: string | null;
  type: 'oral' | 'written';
  scheduledDate: string;
  timeSlot: string;
  timeZone: string;
  zoomLink: string | null;
  availabilityStatus: 'upcoming' | 'open' | 'completed';
  createdAt: string;
  updatedAt: string;
}

/** GET /api/student/examinations — exam row + eligibility/paper/session picks. */
export type ApiStudentExaminationRow = ApiExaminationRow & {
  description?: string | null;
  instructions?: string | null;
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

// ── Curriculum: courses, lessons, mutoon ────────────────────────────────────

export interface ApiCourseRow {
  id: string;
  batchId: string;
  mutoonId: string;
  teacherId: string | null;
  title: string;
  arabicTitle: string;
  status: 'active' | 'completed' | 'upcoming';
  orderIndex: number;
  isAssigned: boolean;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiLessonMaterialRow {
  id: string;
  lessonId: string;
  type: string;
  title: string;
  description: string | null;
  arabicContent: string | null;
  durationSeconds: number | null;
  storageKey: string | null;
  fileSizeBytes: number | null;
  fileSizeLabel: string | null;
  pageReference: string | null;
  orderIndex: number;
  createdAt: string;
}

export interface ApiLessonRow {
  id: string;
  courseId: string;
  mutoonId: string;
  orderIndex: number;
  title: string;
  arabicTitle: string;
  assignedPortion: string;
  createdAt: string;
}

/** GET /api/student/lessons/[courseId] — lesson rows with embedded materials. */
export type ApiStudentLessonRow = ApiLessonRow & { materials: ApiLessonMaterialRow[] };

export interface ApiMutoonRow {
  id: string;
  title: string;
  arabicTitle: string;
  author: string;
  arabicAuthor: string;
  discipline: string;
  level: string;
  totalSections: number;
  totalLinesOrItems: number;
  summary: string;
  sampleArabicExcerpt: string | null;
  displayOrder: number;
  coverImageUrl: string | null;
  isActive: boolean;
  usedByBatchIds?: string[];
  createdAt: string;
}

/** GET /api/student/mutoon — current matn plus completed matn history. */
export interface ApiMutoonProgress {
  current: ApiMutoonRow | null;
  completed: (ApiMutoonRow & { completedAt: string })[];
}

// ── Results ──────────────────────────────────────────────────────────────────

/** student_result_records row (all marks are stringified numerics). */
export interface ApiStudentResultRow {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  mutoonTitle: string;
  resultType: 'weekly_result' | 'assessment_result' | 'final_result';
  status: 'draft' | 'published';
  thathbeetMarks: ApiMarkOrNull;
  newMemorizationMarks: ApiMarkOrNull;
  liveRecitalMarks: ApiMarkOrNull;
  liveRecitalSessionsAttended: number | null;
  weeklyThathbeetMarks: ApiMarkOrNull;
  writtenExamMarks: ApiMarkOrNull;
  oralExamMarks: ApiMarkOrNull;
  totalMarks: ApiMark;
  maxTotalMarks: ApiMark;
  combinedExamScore: ApiMarkOrNull;
  maxCombinedExamScore: ApiMark;
  examPercentage: number | null;
  examPassStatus: 'pass' | 'fail' | 'not_applicable';
  publishedAt: string | null;
  updatedAt: string;
  publishedBy: string | null;
  teacherRemarks: string | null;
}

/** GET /api/admin/results — result rows enriched with student/batch identity. */
export type ApiAdminResultRow = ApiStudentResultRow & {
  studentName: string;
  studentEmail: string;
  batchCode: string;
  batchName: string;
};

/** weekly_result_records row (scores/maxes are stringified numerics). */
export interface ApiWeeklyResultRow {
  id: string;
  studentId: string;
  batchId: string;
  courseId: string;
  mutoonTitle: string;
  weekNumber: number;
  weekLabel: string;
  status: 'draft' | 'published';
  dailyThathbeetScore: ApiMark;
  dailyThathbeetMax: ApiMark;
  newMemorizationScore: ApiMark;
  newMemorizationMax: ApiMark;
  weeklyThathbeetScore: ApiMarkOrNull;
  weeklyThathbeetMax: ApiMarkOrNull;
  liveRecitalScore: ApiMark;
  liveRecitalMax: ApiMark;
  recitalAttended: boolean;
  weeklyTotal: ApiMark;
  weeklyMax: ApiMark;
  teacherFeedback: string;
  publishedAt: string | null;
}

// ── Communication ────────────────────────────────────────────────────────────

export interface ApiAnnouncementRow {
  id: string;
  title: string;
  body: string;
  category: string | null;
  audience: 'all' | 'batch' | 'teachers';
  batchId: string | null;
  priority: 'standard' | 'important';
  publishedAt: string;
  expiresAt: string | null;
  attachmentTitle: string | null;
  attachmentUrl: string | null;
  archived: boolean;
  authorId: string | null;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiNotificationRow {
  id: string;
  recipientUserId: string;
  recipientRole: string;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
  href: string;
}

// ── Registrations, people, permissions, settings ────────────────────────────

export interface ApiRegistrationFormBatch {
  id: string;
  code: string;
  name: string;
  status: string;
  bannerImageUrl?: string | null;
  recitalSlotOptions?: unknown;
  curriculumTexts?: string[] | null;
}

export interface ApiRegistrationForm {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  instructions: string | null;
  formType: 'existing_student_onboarding' | 'new_admission';
  status: 'draft' | 'published' | 'closed';
  opensAt: string | null;
  closesAt: string | null;
  configuration: unknown;
  onboardingConfiguration?: OnboardingFormConfiguration | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  batches: ApiRegistrationFormBatch[];
  submissionCount: number;
}

/** registration_applications row. */
export interface ApiRegistrationRow {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  phone: string;
  age: string | null;
  gender: string | null;
  nationality: string | null;
  country: string;
  timeZone: string;
  preferredBatchId: string | null;
  recitalGroupPreference: string | null;
  arabicReadingLevel: string;
  priorMutoonExperience: string;
  motivation: string | null;
  weeklyCommitmentHours: string;
  agreedExpectations: boolean;
  agreedPrivacyCovenant: boolean;
  status: 'submitted' | 'under_review' | 'interview_scheduled' | 'accepted' | 'waitlisted' | 'declined';
  submittedAt: string;
  assignedBatchName: string | null;
  reviewerNotes: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/admin/students — student profile rows joined with user identity. */
export interface ApiAdminStudentRow {
  id: string;
  batchId: string;
  recitalGroupId: string | null;
  timeZone: string;
  enrolledAt: string;
  status: string;
  dailyThathbeetStreak: number;
  completedAssignments: number;
  totalAssigned: number;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

/** GET /api/teacher/students — teacher-scoped student roster. */
export interface ApiTeacherStudentRow {
  id: string;
  batchId: string;
  recitalGroupId: string | null;
  timeZone: string;
  status: string;
  dailyThathbeetStreak: number;
  fullName: string;
  email: string;
}

/** GET /api/admin/teachers — teacher rows with assigned batch ids. */
export interface ApiAdminTeacherRow {
  id: string;
  title: string;
  timeZone: string;
  focusDisciplines: string[];
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  batchIds: string[];
  protectedRecordCount: number;
}

/** GET /api/admin/permissions — grant rows joined with the target admin user. */
export interface ApiPermissionRow {
  id: string;
  userId: string;
  permission: string;
  batchId: string | null;
  grantedBy: string;
  grantedAt: string;
  revokedAt: string | null;
  fullName: string;
  email: string;
}

/** platform_settings singleton row. */
export interface ApiSettingsRow {
  id: number;
  programName: string;
  weeklyThathbeetDefaultEnabled: boolean;
  defaultExamPassPercentage: number;
  defaultMaxRecitalSessions: number;
  allowStudentAudioUpload: boolean;
  requirePrivacyAcknowledgment: boolean;
  storageCleanupThresholdPercent: number;
  updatedAt: string;
  updatedBy: string | null;
}

/** GET /api/student/profile — profile body (PUT accepts { fullName, timeZone }). */
export interface ApiProfileRow {
  id: string;
  email: string;
  fullName: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  timeZone: string;
  enrolledAt: string;
  status: string;
  dailyThathbeetStreak: number;
  role: 'student';
  weeklyThathbeetActive: boolean;
}

// ── Teacher progress & admin reports ─────────────────────────────────────────

export interface ApiProgressStudentRow {
  id: string;
  fullName: string;
  email: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  timeZone: string;
  status: string;
  completedAssignments: number;
  totalAssigned: number;
  dailyThathbeetStreak: number;
  submittedCount: number;
  progressPercentage: number;
}

/** GET /api/teacher/progress — filtered, paginated roster + summary. */
export interface ApiProgressResponse {
  students: ApiProgressStudentRow[];
  batches: { id: string; code: string; name: string }[];
  summary: { totalStudents: number; averageProgress: number; needsAttention: number; activeStreaks: number };
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface ApiTeacherProgressFilters {
  batchId?: string;
  search?: string;
  performance?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

/** GET /api/teacher/progress/[studentId] — per-student detail payload. */
export interface ApiTeacherProgressDetail {
  student: {
    id: string;
    fullName: string;
    email: string;
    batchId: string;
    batchCode: string;
    batchName: string;
    timeZone: string;
    status: string;
    enrolledAt: string;
    completedAssignments: number;
    totalAssigned: number;
    dailyThathbeetStreak: number;
    progressPercentage: number;
  };
  metrics: { submitted: number; totalSubmissions: number };
  submissions: {
    id: string;
    category: ApiAssignmentCategory;
    mutoonTitle: string;
    portionLabel: string;
    status: string;
    submittedAt: string | null;
    submissionDate: string | null;
    attemptNumber: number;
  }[];
  weeklyHistory: {
    id: string;
    weekNumber: number;
    weekLabel: string;
    status: string;
    dailyThathbeetScore: ApiMark;
    dailyThathbeetMax: ApiMark;
    newMemorizationScore: ApiMark;
    newMemorizationMax: ApiMark;
    liveRecitalScore: ApiMark;
    liveRecitalMax: ApiMark;
    weeklyThathbeetScore: ApiMarkOrNull;
    weeklyThathbeetMax: ApiMarkOrNull;
    weeklyTotal: ApiMark;
    weeklyMax: ApiMark;
    recitalAttended: boolean;
    teacherFeedback: string;
    publishedAt: string | null;
  }[];
  recitalHistory: {
    sessionId: string;
    date: string;
    revisionMaterial: string;
    participationStatus: string;
    marksAwarded: ApiMarkOrNull;
    teacherNotes: string | null;
  }[];
}

// ── Certificates ─────────────────────────────────────────────────────────────

export interface ApiCertificateDesign {
  backgroundColor?: string;
  borderStyle?: 'classic' | 'modern' | 'minimal' | 'ornate';
  logoUrl?: string;
  stampUrl?: string;
  bodyText?: string;
  bodyTextAr?: string;
  signatories?: { name: string; title: string; signatureUrl?: string }[];
  showCertificateId?: boolean;
  showQrCode?: boolean;
  primaryColor?: string;
  accentColor?: string;
  /** Set when template was created from a built-in; used for reset-to-original. */
  builtinId?: string;
  fontFamily?: string;
  borderWidth?: number;
  patternStyle?: 'none' | 'geometric' | 'floral' | 'lines';
  headerStyle?: 'centered' | 'split' | 'minimal';
  showWatermark?: boolean;
  watermarkText?: string;
  accentBand?: boolean;
}

export interface ApiEligibilityConfig {
  requireExamPass?: boolean;
  minExamPercentage?: number;
  requireResultType?: 'final_result' | 'assessment_result' | null;
  requiredMutoonIds?: string[];
}

export interface ApiCertificateTemplateRow {
  id: string;
  name: string;
  titleEn: string;
  titleAr: string;
  programName: string;
  orientation: 'landscape' | 'portrait';
  status: 'draft' | 'published' | 'archived';
  design: ApiCertificateDesign;
  eligibilityConfig: ApiEligibilityConfig;
  autoIssue: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiIssuedCertificateRow {
  id: string;
  certificateNumber: string;
  templateId: string;
  studentId: string;
  batchId: string;
  status: 'issued' | 'published' | 'revoked' | 'replaced';
  issueDate: string;
  publishedAt: string | null;
  issuedBy: string;
  studentNameSnapshot: string;
  batchNameSnapshot: string;
  programNameSnapshot: string;
  completedMutoonSnapshot: string[];
  revokedAt: string | null;
  revokedBy: string | null;
  revocationReason: string | null;
  replacedById: string | null;
  createdAt: string;
  updatedAt: string;
  /** Joined fields */
  templateName?: string;
  templateTitleEn?: string;
  templateTitleAr?: string;
  templateDesign?: ApiCertificateDesign;
  templateOrientation?: 'landscape' | 'portrait';
}

export interface ApiCertificateEligibleStudent {
  studentId: string;
  studentName: string;
  studentEmail: string;
  batchId: string;
  batchCode: string;
  batchName: string;
  isEligible: boolean;
  reason: string;
  existingCertificateId: string | null;
}

/** GET /api/admin/reports — platform totals plus per-batch/exam rates. */
export interface ApiReportsResponse {
  totalStudents: number;
  totalTeachers: number;
  totalBatches: number;
  submissionRates: { batchId: string; batchCode: string; rate: number }[];
  recitalParticipationRates: { batchId: string; batchCode: string; rate: number }[];
  examPassRates: { examinationId: string; title: string; passRate: number }[];
}
