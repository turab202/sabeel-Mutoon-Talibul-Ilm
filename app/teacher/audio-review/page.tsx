'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherAudioReviewPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      title="Audio Playback & Review"
      subtitle="Listen to student recordings across Daily Thathbeet, New Memorization, and Weekly Thathbeet, and issue acceptance or correction directives."
    />
  );
}
