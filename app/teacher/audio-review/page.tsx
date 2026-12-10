'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherAudioReviewPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      legacyReviewTools
      title="Legacy Audio Review Tools"
      subtitle="This preserved route contains legacy individual-recording actions. They are not part of the confirmed teaching workflow."
    />
  );
}
