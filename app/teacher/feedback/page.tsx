'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherFeedbackPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      mode="feedback_followup"
      legacyReviewTools
      title="Legacy Audio Feedback Tools"
      subtitle="Preserved for coordination review. Memorization feedback belongs with the weekly live recital workflow."
    />
  );
}
