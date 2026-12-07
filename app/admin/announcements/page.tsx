'use client';

import React from 'react';
import { AnnouncementsManagementWorkspace } from '@/features/announcements/AnnouncementsManagementWorkspace';

export default function AdminAnnouncementsPage() {
  return <AnnouncementsManagementWorkspace scope="admin" />;
}
