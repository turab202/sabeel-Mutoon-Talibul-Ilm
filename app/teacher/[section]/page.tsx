import React from 'react';
import { WorkspaceSectionView } from '@/components/shared/WorkspaceSectionView';

export default async function TeacherSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return <WorkspaceSectionView role="teacher" sectionSlug={section} />;
}
