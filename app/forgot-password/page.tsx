'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { apiFetch } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
        skipAuth: true,
        retry: false,
      });
    } catch {
      // Swallowed deliberately: the response must not reveal whether the email exists.
    }
    // Always show success to prevent email enumeration
    setSubmitted(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <main className="flex-1 max-w-md mx-auto w-full px-4 py-12 space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Reset Your Password
            </h1>
            <p className="text-sm text-[#737B75]">
              Enter your registered email address and we will send you a reset link.
            </p>
          </div>

          {submitted ? (
            <div className="space-y-4">
              <p className="text-sm text-[#202923]">
                If that email is registered, a password reset link has been sent. Check your inbox.
              </p>
              <Link
                href="/login"
                className="text-sm text-[#173D35] hover:underline underline-offset-2"
              >
                Return to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FieldWrapper label="Email Address" htmlFor="forgot-email" required>
                <Input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@sabeelunnajaah.org"
                />
              </FieldWrapper>

              {error && <p className="text-xs text-[#B42318] font-medium">{error}</p>}

              <Button type="submit" className="w-full" loading={loading} disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </Button>

              <div className="text-center">
                <Link
                  href="/login"
                  className="text-xs text-[#737B75] hover:text-[#173D35]"
                >
                  Back to sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
