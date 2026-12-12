/**
 * TypeScript types for the Smart Examination System.
 * Do NOT add these to types/domain.ts — they live here exclusively.
 */

// ─── Status / source enums ────────────────────────────────────────────────────

export type ExamPaperStatus = 'draft' | 'published' | 'archived';

export type ExamSessionStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'timed_out'
  | 'graded';

export type EligibilitySource =
  | 'recital_attendance'
  | 'admin_exception'
  | 'automatic';

// ─── Core entity types ────────────────────────────────────────────────────────

export interface ExamPaper {
  id: string;
  examinationId: string | null;
  title: string;
  description: string | null;
  instructions: string | null;
  totalMarks: string; // numeric stored as string by Drizzle
  passingPercentage: number;
  durationMinutes: number;
  allowedAttempts: number;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  showAnswersAfterRelease: boolean;
  status: ExamPaperStatus;
  publishedAt: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExamQuestion {
  id: string;
  paperId: string;
  orderIndex: number;
  questionText: string;
  arabicText: string | null;
  marks: string; // numeric stored as string by Drizzle
  explanation: string | null;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * ExamOption includes isCorrect — for admin/grading use only.
 * NEVER send this to student clients.
 */
export interface ExamOption {
  id: string;
  questionId: string;
  orderIndex: number;
  optionText: string;
  arabicText: string | null;
  isCorrect: boolean;
  createdAt: Date;
}

/**
 * ExamOptionSafe omits isCorrect — safe to send to student clients.
 */
export type ExamOptionSafe = Omit<ExamOption, 'isCorrect'>;

export interface ExamSession {
  id: string;
  examinationId: string;
  paperId: string;
  studentId: string;
  batchId: string;
  attemptNumber: number;
  status: ExamSessionStatus;
  startedAt: Date | null;
  submittedAt: Date | null;
  autoSubmitted: boolean;
  expiresAt: Date | null;
  score: string | null; // numeric stored as string by Drizzle
  percentage: string | null;
  passed: boolean | null;
  gradedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExamAnswer {
  id: string;
  sessionId: string;
  questionId: string;
  selectedOptionId: string | null; // null = unanswered
  answeredAt: Date;
  updatedAt: Date;
}

export interface ExamEligibility {
  id: string;
  examinationId: string;
  studentId: string;
  isEligible: boolean;
  eligibilitySource: EligibilitySource;
  recitalSessionId: string | null;
  exceptionReason: string | null;
  grantedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExamAuditLog {
  id: string;
  examinationId: string | null;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  payload: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
}

// ─── Composite types ──────────────────────────────────────────────────────────

/** Question with options safe for student-facing API responses. */
export type ExamQuestionWithOptions = ExamQuestion & {
  options: ExamOptionSafe[];
};

/** Full session detail with questions (student-safe) and recorded answers. */
export type ExamSessionWithDetails = ExamSession & {
  questions: ExamQuestionWithOptions[];
  answers: ExamAnswer[];
};

/** Question with full options including isCorrect — admin/grading use only. */
export type AdminExamQuestionWithOptions = ExamQuestion & {
  options: ExamOption[];
};
