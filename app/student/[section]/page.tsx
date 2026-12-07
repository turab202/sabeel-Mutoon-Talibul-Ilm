import React from 'react';
import { WorkspaceSectionView } from '@/components/shared/WorkspaceSectionView';

export default async function StudentSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return <WorkspaceSectionView role="student" sectionSlug={section} />;
}
