'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherDailySubmissionsPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      fixedCategory="daily_thathbeet"
      title="Daily Thathbeet Participation"
      subtitle="Track daily Thathbeet submissions for your assigned cohorts. Memorization checks take place during weekly live recitals."
    />
  );
}
