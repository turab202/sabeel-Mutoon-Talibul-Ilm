import React from 'react';
import { WorkspaceShell } from '@/components/layouts/WorkspaceShell';

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceShell role="student">{children}</WorkspaceShell>;
}
