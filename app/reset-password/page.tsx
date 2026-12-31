'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { InlineLoading } from '@/components/ui/LoadingStates';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { apiFetch } from '@/lib/api-client';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password },
        skipAuth: true,
        retry: false,
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <p className="text-sm text-[#B42318]">
        Invalid reset link. Please request a new password reset.
      </p>
    );
  }

  if (submitted) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#202923]">
          Your password has been updated successfully.
        </p>
        <Link
          href="/login"
          className="text-sm text-[#173D35] hover:underline underline-offset-2"
        >
          Sign in with your new password
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FieldWrapper label="New Password" htmlFor="reset-password" required>
        <Input
          id="reset-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />
      </FieldWrapper>

      <FieldWrapper label="Confirm New Password" htmlFor="reset-confirm" required>
        <Input
          id="reset-confirm"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repeat your new password"
        />
      </FieldWrapper>

      {error && <p className="text-xs text-[#B42318] font-medium">{error}</p>}

      <Button type="submit" className="w-full" loading={loading} disabled={loading}>
        {loading ? 'Updating...' : 'Update Password'}
      </Button>

      <div className="text-center">
        <Link href="/login" className="text-xs text-[#737B75] hover:text-[#173D35]">
          Back to sign in
        </Link>
      </div>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <main className="flex-1 max-w-md mx-auto w-full px-4 py-12 space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Set New Password
            </h1>
            <p className="text-sm text-[#737B75]">
              Choose a strong password for your account.
            </p>
          </div>
          <Suspense fallback={<InlineLoading message="Preparing password reset…" />}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
