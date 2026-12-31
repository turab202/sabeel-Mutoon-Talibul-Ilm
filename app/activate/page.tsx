'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { InlineLoading } from '@/components/ui/LoadingStates';
import { FieldWrapper, Input } from '@/components/ui/Input';

function ActivateForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('No activation token found in this link. Please check the link you received.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error ?? 'Activation failed. Please try again.');
      }
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-4 max-w-md mx-auto">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold text-[#202923]">Link expired or already used</h1>
            <p className="text-sm text-[#525D56] mt-1">
              This activation link is invalid, expired, or has already been used. Contact your
              administrator to request a new activation link.
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-8 space-y-4 max-w-md mx-auto">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#1E6B4B] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h1 className="text-xl font-semibold text-[#202923]">Account Activated</h1>
            <p className="text-sm text-[#525D56] mt-1">
              Your account has been activated successfully. You can now log in with your new
              password.
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A]"
        >
          Log in now
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-5 max-w-md mx-auto"
    >
      <div className="border-b border-[#E7E9E3] pb-4 flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-[#173D35] shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h1 className="font-display text-xl font-semibold text-[#173D35]">Set Your Password</h1>
          <p className="text-xs text-[#737B75] mt-1">
            Choose a secure password to activate your SABEEL account.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <FieldWrapper label="New Password" htmlFor="activate-password" required>
        <Input
          id="activate-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />
      </FieldWrapper>

      <FieldWrapper label="Confirm Password" htmlFor="activate-confirm" required>
        <Input
          id="activate-confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your password"
          autoComplete="new-password"
        />
      </FieldWrapper>

      <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={submitting}>
        {submitting ? 'Activating…' : 'Activate Account'}
      </Button>
    </form>
  );
}

export default function ActivatePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8 text-center space-y-1">
          <p className="text-xs font-medium text-[#1E6B4B]">Account Activation · SABEEL</p>
          <h2 className="font-display text-2xl font-semibold text-[#173D35]">
            Welcome to Sabeelun Najaah
          </h2>
        </div>
        <Suspense
          fallback={
            <div className="flex justify-center py-12">
              <InlineLoading message="Preparing account activation…" />
            </div>
          }
        >
          <ActivateForm />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
