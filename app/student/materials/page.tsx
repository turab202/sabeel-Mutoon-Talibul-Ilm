'use client';

import React from 'react';
import { MutoonLessonReader } from '@/features/student/MutoonLessonReader';
import { useSabeel } from '@/features/authentication/SabeelProvider';

export default function StudentMaterialsPage() {
  const { activeStudentBatch } = useSabeel();
  return <MutoonLessonReader key={activeStudentBatch.id} />;
}
