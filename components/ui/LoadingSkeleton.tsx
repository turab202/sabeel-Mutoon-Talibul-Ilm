import React from 'react';
import { TableSkeleton } from '@/components/ui/LoadingStates';

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4" role="status" aria-label="Loading records">
      <div className="sabeel-skeleton h-5 w-48 rounded-md" aria-hidden="true" />
      <TableSkeleton rows={rows} />
    </div>
  );
}
