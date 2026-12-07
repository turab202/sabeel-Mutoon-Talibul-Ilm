import React from 'react';
import { WorkspaceShell } from '@/components/layouts/WorkspaceShell';

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceShell role="teacher">{children}</WorkspaceShell>;
}
