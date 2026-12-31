import React from 'react';
import { cn } from '@/lib/utils';

export type DashboardRole = 'admin' | 'student' | 'teacher';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('sabeel-skeleton rounded-md', className)}
      {...props}
    />
  );
}

export function LoadingIndicator({
  className,
  label = 'Loading',
  decorative = false,
}: {
  className?: string;
  label?: string;
  decorative?: boolean;
}) {
  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : label}
      className={cn(
        'inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent',
        className,
      )}
      role={decorative ? undefined : 'status'}
    />
  );
}

export function FullPageLoading({
  message = 'Preparing your learning workspace…',
  description = 'Your Sabeelun Najaah experience will be ready in a moment.',
}: {
  message?: string;
  description?: string;
}) {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-[#F7F5ED] px-5 py-12"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E7E9E3] bg-[#FFFFFF] px-6 py-9 text-center shadow-[0_12px_40px_rgba(23,61,53,0.06)] sm:px-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#DCE8D9] bg-[#F0F3E9]">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#173D35]/20 border-t-[#173D35]" aria-hidden="true" />
        </div>
        <p className="mt-5 font-display text-xl font-semibold tracking-tight text-[#173D35]">
          SABEEL
        </p>
        <p className="mt-1 text-xs text-[#737B75]">Sabeelun Najaah</p>
        <p className="mt-6 text-sm font-semibold text-[#202923]">{message}</p>
        <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-[#737B75]">{description}</p>
        <div className="mx-auto mt-6 h-1 w-full max-w-[190px] overflow-hidden rounded-full bg-[#EFECE0]" aria-hidden="true">
          <div className="h-full w-2/5 rounded-full bg-[#173D35] animate-loading-progress" />
        </div>
      </div>
    </main>
  );
}

function SkeletonLines({ count = 2 }: { count?: number }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton
          key={index}
          className={cn('h-3', index === count - 1 ? 'w-3/5' : 'w-full')}
        />
      ))}
    </div>
  );
}

function DataRows({ count = 4 }: { count?: number }) {
  return (
    <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-3">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn('h-3', index % 2 === 0 ? 'w-2/3' : 'w-1/2')} />
            <Skeleton className="h-2.5 w-1/3" />
          </div>
          <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4', className)} aria-hidden="true">
      <div className="flex items-start gap-3">
        <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-6 w-1/3" />
        </div>
      </div>
      <div className="mt-4">
        <SkeletonLines count={2} />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E7E9E3] bg-[#FFFFFF]" aria-hidden="true">
      <div className="flex gap-4 border-b border-[#E7E9E3] bg-[#FAF8F2] px-4 py-3">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className={cn('h-3', index === 0 ? 'w-1/4' : 'w-1/6')} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center gap-4 border-b border-[#E7E9E3] px-4 py-3 last:border-0">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className={cn('h-3', column === 0 ? 'w-1/4' : 'w-1/6')} />
          ))}
        </div>
      ))}
    </div>
  );
}

function DashboardSkeleton({ role }: { role: DashboardRole }) {
  const heading =
    role === 'admin'
      ? 'Administrator overview'
      : role === 'teacher'
        ? 'Teacher workspace'
        : 'Learning dashboard';

  return (
    <div className="space-y-5" aria-hidden="true">
      <header className="flex flex-col gap-3 rounded-2xl border border-[#E7E9E3] bg-[#F1F3E9] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="hidden h-11 w-11 shrink-0 rounded-full sm:block" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
        </div>
        <Skeleton className="h-10 w-40 max-w-full rounded-lg" />
      </header>
      <p className="sr-only">{heading}</p>
      <section className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 sm:gap-3">
        {Array.from({ length: 3 }, (_, index) => <CardSkeleton key={index} className="p-3" />)}
      </section>
      {role === 'student' ? (
        <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
            <Skeleton className="h-5 w-40" />
            <div className="space-y-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="flex items-center gap-3 border-b border-[#E7E9E3] pb-3 last:border-0">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-2.5 w-1/2" /></div>
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
              ))}
            </div>
          </section>
          <div className="space-y-5">
            {['Weekly learning portions', 'Upcoming examinations'].map((title) => (
              <section key={title} className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
                <Skeleton className="h-4 w-44" />
                <DataRows count={2} />
              </section>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
            <Skeleton className="h-5 w-36" />
            <DataRows count={role === 'admin' ? 4 : 3} />
          </section>
          <div className="space-y-5">
            <section className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
              <Skeleton className="h-5 w-48" />
              <DataRows count={3} />
            </section>
            <section className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4">
              <Skeleton className="h-5 w-40" />
              <DataRows count={2} />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

export function ListSkeleton({ message = 'Loading list…', rows = 5 }: { message?: string; rows?: number }) {
  return (
    <div className="space-y-5">
      <InlineLoading message={message} />
      <header className="space-y-2 border-b border-[#E7E9E3] pb-4" aria-hidden="true">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-56 max-w-full" />
        <Skeleton className="h-3 w-80 max-w-full" />
      </header>
      <DataRows count={rows} />
    </div>
  );
}

export function PageSkeleton({ message = 'Loading page…' }: { message?: string }) {
  return (
    <div className="space-y-5">
      <InlineLoading message={message} />
      <header className="space-y-2 border-b border-[#E7E9E3] pb-4" aria-hidden="true">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-56 max-w-full" />
        <Skeleton className="h-3 w-80 max-w-full" />
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3" aria-hidden="true">
        <Skeleton className="h-9 w-56 max-w-full rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <TableSkeleton rows={5} columns={4} />
    </div>
  );
}

export function CardGridSkeleton({ message = 'Loading content…' }: { message?: string }) {
  return (
    <div className="space-y-5">
      <InlineLoading message={message} />
      <header className="space-y-2 border-b border-[#E7E9E3] pb-4" aria-hidden="true">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-56 max-w-full" />
        <Skeleton className="h-3 w-80 max-w-full" />
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4" aria-hidden="true">
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-4 w-3/5" />
            <SkeletonLines count={2} />
            <Skeleton className="h-8 w-28 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FormSkeleton({ message = 'Loading form…' }: { message?: string }) {
  return (
    <div className="space-y-5 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-5 sm:p-6">
      <InlineLoading message={message} />
      <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className={index === 5 ? 'sm:col-span-2' : ''}>
            <Skeleton className="mb-2 h-3 w-28" />
            <Skeleton className={index === 5 ? 'h-24 w-full rounded-lg' : 'h-10 w-full rounded-lg'} />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-32 rounded-lg" aria-hidden="true" />
    </div>
  );
}

export function InlineLoading({ message }: { message?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-[#737B75]" role="status" aria-live="polite">
      <LoadingIndicator className="h-3.5 w-3.5 text-[#173D35]" decorative />
      {message && <span>{message}</span>}
    </span>
  );
}

export { DashboardSkeleton };
