'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-md mx-auto w-full px-4 py-12">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Reset Password
            </h1>
            <p className="text-sm text-[#737B75]">
              Enter your registered email address to receive simulated password recovery
              instructions.
            </p>
          </div>

          {sent ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg p-4 text-sm text-[#1E6B4B]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  If an account matches <span className="font-medium">{email}</span>, recovery
                  instructions have been queued (mock preview).
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full h-10 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <FieldWrapper
                label="Registered Email"
                htmlFor="forgot-email"
                required
                error={error ?? undefined}
              >
                <Input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@sabeelunnajaah.org"
                />
              </FieldWrapper>

              <Button type="submit" className="w-full">
                Send Recovery Instructions
              </Button>

              <div className="text-center pt-1">
                <Link href="/login" className="text-xs text-[#173D35] hover:underline">
                  Back to Sign In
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
