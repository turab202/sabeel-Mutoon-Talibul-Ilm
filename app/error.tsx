'use client';

import { QueryError } from '@/components/shared/AsyncState';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[50vh] w-full max-w-3xl items-center px-4 py-10 sm:px-6">
      <QueryError error={error} onRetry={reset} />
    </main>
  );
}
