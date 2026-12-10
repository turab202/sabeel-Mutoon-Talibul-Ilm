'use client';

import React from 'react';
import { TeacherSubmissionReviewWorkspace } from '@/features/teacher/TeacherSubmissionReviewWorkspace';

export default function TeacherNewMemorizationPage() {
  return (
    <TeacherSubmissionReviewWorkspace
      fixedCategory="new_memorization"
      title="New Memorization Participation"
      subtitle="Track the weekly New Memorization assignment published for each batch. Memorization is checked during the weekly live recital."
    />
  );
}
