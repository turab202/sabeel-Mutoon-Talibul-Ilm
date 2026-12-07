'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherFeedbackPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      mode="feedback_followup"
      title="Feedback, Corrections & Resubmissions"
      subtitle="Track recordings flagged for line corrections or full resubmission and review updated student attempts."
    />
  );
}
