import React from 'react';

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4 animate-pulse">
      <div className="h-5 w-48 bg-[#EFECE0] rounded" />
      <div className="space-y-2.5 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 bg-[#F7F5ED] rounded-lg border border-[#E7E9E3]" />
        ))}
      </div>
    </div>
  );
}
