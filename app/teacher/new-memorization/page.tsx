'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherNewMemorizationPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      fixedCategory="new_memorization"
      title="New Memorization Submissions"
      subtitle="Assess newly memorized Mutoon lines and Hadith narrations for vowel accuracy, precision, and fluency."
    />
  );
}
