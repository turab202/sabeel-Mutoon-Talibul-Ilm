'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  DashboardRole,
  DashboardSkeleton,
  CardGridSkeleton,
  FormSkeleton,
  InlineLoading,
  ListSkeleton,
  PageSkeleton,
} from '@/components/ui/LoadingStates';

export function QuerySkeleton({
  text,
  variant = 'page',
  role,
}: {
  text?: string;
  variant?: 'page' | 'dashboard' | 'cards' | 'form' | 'list';
  role?: DashboardRole;
}) {
  const message = text ?? 'Loading your workspace…';
  if (variant === 'dashboard') {
    return (
      <div className="space-y-5">
        <InlineLoading message={message} />
        <DashboardSkeleton role={role ?? 'student'} />
      </div>
    );
  }
  if (variant === 'cards') return <CardGridSkeleton message={message} />;
  if (variant === 'form') return <FormSkeleton message={message} />;
  if (variant === 'list') return <ListSkeleton message={message} />;
  return <PageSkeleton message={message} />;
}

export function QueryError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const message =
    error instanceof TypeError
      ? 'Check your connection and try loading this information again.'
      : 'Please try again. If the problem continues, return in a few moments.';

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
