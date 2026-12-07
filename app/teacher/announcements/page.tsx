'use client';

import React from 'react';
import { AnnouncementsManagementWorkspace } from '@/features/announcements/AnnouncementsManagementWorkspace';

export default function TeacherAnnouncementsPage() {
  return <AnnouncementsManagementWorkspace scope="teacher" />;
}
