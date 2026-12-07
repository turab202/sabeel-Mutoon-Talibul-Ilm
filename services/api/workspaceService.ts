import {
  MOCK_ANNOUNCEMENTS,
  MOCK_ASSIGNMENTS,
  MOCK_BATCHES,
  MOCK_COURSES,
  MOCK_EXAMINATIONS,
  MOCK_LESSONS,
  MOCK_MUTOON,
  MOCK_NOTIFICATIONS,
  MOCK_PLATFORM_SETTINGS,
  MOCK_RECITAL_GROUPS,
  MOCK_RECITAL_SESSIONS,
  MOCK_SCHEDULES,
  MOCK_SCORING_CONFIGS,
  MOCK_STUDENTS,
  MOCK_STUDENT_RESULTS,
  MOCK_SUBMISSIONS,
  MOCK_TEACHERS,
  MOCK_WAITLIST_REQUESTS,
  MOCK_WEEKLY_PORTIONS,
  MOCK_WEEKLY_RESULTS,
} from '@/services/mock/data';
import {
  Announcement,
  Assignment,
  AudioSubmission,
  Batch,
  BatchScoringConfig,
  Course,
  Examination,
  RecitalSession,
  StudentProfile,
  StudentResultRecord,
  StudyScheduleEntry,
  WeeklyPortionPack,
  WeeklyResultRecord,
} from '@/types/domain';

export function computeExamMetrics({
  writtenExamMarks,
  oralExamMarks,
  maxWrittenExam = 20,
  maxOralExam = 10,
  passPercentage = 70,
}: {
  writtenExamMarks: number | null;
  oralExamMarks: number | null;
  maxWrittenExam?: number;
  maxOralExam?: number;
  passPercentage?: number;
}): {
  combinedExamScore: number | null;
  maxCombinedExamScore: number;
  examPercentage: number | null;
  examPassStatus: 'pass' | 'fail' | 'not_applicable';
} {
  const maxCombinedExamScore = maxWrittenExam + maxOralExam;
  if (writtenExamMarks === null || oralExamMarks === null || maxCombinedExamScore <= 0) {
    return {
      combinedExamScore: null,
      maxCombinedExamScore,
      examPercentage: null,
      examPassStatus: 'not_applicable',
    };
  }
  const combinedExamScore = Number((writtenExamMarks + oralExamMarks).toFixed(2));
  const examPercentage = Math.round((combinedExamScore / maxCombinedExamScore) * 100);
  const examPassStatus = examPercentage >= passPercentage ? 'pass' : 'fail';

  return {
    combinedExamScore,
    maxCombinedExamScore,
    examPercentage,
    examPassStatus,
  };
}

export function computeResultTotals({
  config,
  thathbeetMarks,
  newMemorizationMarks,
  liveRecitalMarks,
  weeklyThathbeetMarks,
  writtenExamMarks,
  oralExamMarks,
}: {
  config: BatchScoringConfig;
  thathbeetMarks: number | null;
  newMemorizationMarks: number | null;
  liveRecitalMarks: number | null;
  weeklyThathbeetMarks: number | null;
  writtenExamMarks: number | null;
  oralExamMarks: number | null;
}) {
  let totalMarks = 0;
  let maxTotalMarks = 0;

  if (config.useThathbeet) {
    maxTotalMarks += config.maxThathbeet;
    totalMarks += thathbeetMarks ?? 0;
  }
  if (config.useNewMemorization) {
    maxTotalMarks += config.maxNewMemorization;
    totalMarks += newMemorizationMarks ?? 0;
  }
  if (config.useLiveRecital) {
    maxTotalMarks += config.maxLiveRecital;
    totalMarks += liveRecitalMarks ?? 0;
  }
  if (config.useWeeklyThathbeet) {
    maxTotalMarks += config.maxWeeklyThathbeet;
    totalMarks += weeklyThathbeetMarks ?? 0;
  }
  if (config.useWrittenExam) {
    maxTotalMarks += config.maxWrittenExam;
    totalMarks += writtenExamMarks ?? 0;
  }
  if (config.useOralExam) {
    maxTotalMarks += config.maxOralExam;
    totalMarks += oralExamMarks ?? 0;
  }

  const examMetrics = computeExamMetrics({
    writtenExamMarks: config.useWrittenExam ? writtenExamMarks : null,
    oralExamMarks: config.useOralExam ? oralExamMarks : null,
    maxWrittenExam: config.useWrittenExam ? config.maxWrittenExam : 0,
    maxOralExam: config.useOralExam ? config.maxOralExam : 0,
    passPercentage: config.examPassPercentage,
  });

  return {
    totalMarks: Number(totalMarks.toFixed(2)),
    maxTotalMarks: Number(maxTotalMarks.toFixed(2)),
    ...examMetrics,
  };
}

export const ACTIVE_MOCK_TODAY = '2026-12-02';

export function getSubmissionDate(sub: AudioSubmission): string | null {
  if (sub.submissionDate) return sub.submissionDate;
  if (sub.submittedAt) return sub.submittedAt.slice(0, 10);
  return null;
}

export function isSubmittedStatus(status: AudioSubmission['status']): boolean {
  return status !== 'not_submitted' && status !== 'draft';
}

export function isWeeklyCompletedStatus(status: AudioSubmission['status']): boolean {
  return status === 'submitted' || status === 'pending_review' || status === 'accepted';
}

export function formatShortDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${months[dt.getUTCMonth()]} ${String(dt.getUTCDate()).padStart(2, '0')} (${days[dt.getUTCDay()]})`;
}

export const workspaceService = {
  getInitialState() {
    return {
      batches: MOCK_BATCHES,
      mutoon: MOCK_MUTOON,
      courses: MOCK_COURSES,
      lessons: MOCK_LESSONS,
      students: MOCK_STUDENTS,
      teachers: MOCK_TEACHERS,
      assignments: MOCK_ASSIGNMENTS,
      submissions: MOCK_SUBMISSIONS,
      schedules: MOCK_SCHEDULES,
      recitalGroups: MOCK_RECITAL_GROUPS,
      recitalSessions: MOCK_RECITAL_SESSIONS,
      examinations: MOCK_EXAMINATIONS,
      announcements: MOCK_ANNOUNCEMENTS,
      notifications: MOCK_NOTIFICATIONS,
      scoringConfigs: MOCK_SCORING_CONFIGS,
      studentResults: MOCK_STUDENT_RESULTS,
      weeklyResults: MOCK_WEEKLY_RESULTS,
      platformSettings: MOCK_PLATFORM_SETTINGS,
      waitlistRequests: MOCK_WAITLIST_REQUESTS,
      weeklyPortions: MOCK_WEEKLY_PORTIONS,
    };
  },

  isWeeklyThathbeetEligible(batch: Batch | undefined): boolean {
    if (!batch) return false;
    return batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0;
  },

  getStudentAssignments(
    assignments: Assignment[],
    batch: Batch | undefined
  ): Assignment[] {
    if (!batch) return [];
    const allowWeekly = this.isWeeklyThathbeetEligible(batch);
    return assignments.filter((a) => {
      if (a.batchId !== batch.id) return false;
      if (a.category === 'weekly_thathbeet' && !allowWeekly) return false;
      return true;
    });
  },

  getDailyThathbeetForDate(
    assignments: Assignment[],
    batchId: string,
    date: string = ACTIVE_MOCK_TODAY
  ): Assignment | undefined {
    const dailyList = assignments
      .filter((a) => a.batchId === batchId && a.category === 'daily_thathbeet')
      .sort((a, b) => a.assignedDate.localeCompare(b.assignedDate));
    return (
      dailyList.find((a) => a.assignedDate === date) ??
      dailyList.find((a) => a.assignedDate === ACTIVE_MOCK_TODAY) ??
      dailyList[0]
    );
  },

  getBatchStudyDates(
    assignments: Assignment[],
    schedules: StudyScheduleEntry[],
    batchIds: string[]
  ): string[] {
    const dateSet = new Set<string>();
    for (const a of assignments) {
      if (batchIds.includes(a.batchId) && a.category === 'daily_thathbeet' && a.assignedDate) {
        dateSet.add(a.assignedDate);
      }
    }
    for (const s of schedules) {
      if (batchIds.includes(s.batchId) && s.date) {
        dateSet.add(s.date);
      }
    }
    return Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  },

  getStudentSubmissions(
    submissions: AudioSubmission[],
    studentId: string
  ): AudioSubmission[] {
    return submissions.filter((s) => s.studentId === studentId);
  },

  getStudentCourses(courses: Course[], batchId: string): Course[] {
    return courses.filter((c) => c.batchId === batchId);
  },

  getStudentSchedules(
    schedules: StudyScheduleEntry[],
    batchId: string
  ): StudyScheduleEntry[] {
    return schedules
      .filter((s) => s.batchId === batchId)
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  getStudentRecitals(
    sessions: RecitalSession[],
    student: StudentProfile | undefined
  ): RecitalSession[] {
    if (!student) return [];
    return sessions.filter((s) => s.groupId === student.recitalGroupId);
  },

  getStudentExaminations(
    examinations: Examination[],
    batchId: string,
    completedMutoonIds: string[] = []
  ): Examination[] {
    return examinations.filter(
      (e) => e.batchId === batchId && !completedMutoonIds.includes(e.mutoonId)
    );
  },

  validateExaminationCreation({
    batch,
    mutoonId,
    type,
    examinations,
  }: {
    batch: Batch | undefined;
    mutoonId: string;
    type: 'oral' | 'written';
    examinations: Examination[];
  }): { ok: boolean; error?: string } {
    if (!batch) {
      return { ok: false, error: 'Selected batch could not be found.' };
    }
    if (batch.completedMutoonIds.includes(mutoonId)) {
      return {
        ok: false,
        error:
          'Completed courses do not have examinations. Students submit full-book recordings under Weekly Thathbeet only.',
      };
    }
    const alreadyExists = examinations.some(
      (e) => e.batchId === batch.id && e.mutoonId === mutoonId && e.type === type
    );
    if (alreadyExists) {
      return {
        ok: false,
        error: `This batch already has its single ${
          type === 'written' ? 'Written' : 'Oral'
        } Exam for this book. Only 1 Written and 1 Oral exam are held when the Matn is completed.`,
      };
    }
    return { ok: true };
  },

  /** Strictly scopes published official results to the authenticated student only. */
  getPrivateStudentResults(
    results: StudentResultRecord[],
    studentId: string
  ): StudentResultRecord[] {
    return results.filter(
      (r) => r.studentId === studentId && r.status === 'published'
    );
  },

  /** Strictly scopes published weekly performance results to the authenticated student only. */
  getPrivateStudentWeeklyResults(
    weeklyResults: WeeklyResultRecord[],
    studentId: string
  ): WeeklyResultRecord[] {
    return weeklyResults
      .filter((w) => w.studentId === studentId && w.status === 'published')
      .sort((a, b) => b.weekNumber - a.weekNumber);
  },

  getBatchWeeklyPortions(
    weeklyPortions: WeeklyPortionPack[],
    batchId: string
  ): WeeklyPortionPack[] {
    return weeklyPortions
      .filter((p) => p.batchId === batchId)
      .sort((a, b) => b.weekNumber - a.weekNumber);
  },

  getVisibleStudentAnnouncements(
    announcements: Announcement[],
    batchId: string
  ): Announcement[] {
    return announcements.filter(
      (a) => !a.archived && (a.audience === 'all' || a.batchId === batchId)
    );
  },
};
