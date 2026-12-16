'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function QuerySkeleton({ text }: { text?: string }) {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-xs text-[#737B75]">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#173D35]" aria-hidden="true" />
        <span>{text ?? 'Loading your workspace…'}</span>
      </div>
      <div className="h-28 animate-pulse rounded-xl border border-[#E7E9E3] bg-[#F7F5ED]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-40 animate-pulse rounded-xl border border-[#E7E9E3] bg-[#F7F5ED]" />
        <div className="h-40 animate-pulse rounded-xl border border-[#E7E9E3] bg-[#F7F5ED]" />
      </div>
      <div className="h-24 animate-pulse rounded-xl border border-[#E7E9E3] bg-[#F7F5ED]" />
    </div>
  );
}

export function QueryError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'Something went wrong while loading this page. Please try again.';

  return (
    <div className="space-y-4 rounded-xl border border-[#F0C7C3] bg-[#FDF3F2] p-6" role="alert">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#202923]">We could not load this page</p>
          <p className="text-xs leading-relaxed text-[#525D56]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Try Again</span>
        </Button>
      )}
    </div>
  );
}
