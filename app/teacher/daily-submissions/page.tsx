'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherDailySubmissionsPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      fixedCategory="daily_thathbeet"
      title="Daily Thathbeet Submissions"
      subtitle="Review daily revision recordings across your assigned cohorts to verify ongoing retention of previously memorized portions."
    />
  );
}
