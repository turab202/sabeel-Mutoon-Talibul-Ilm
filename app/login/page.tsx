'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Wrench } from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { UserRole } from '@/types/domain';
import { authStore } from '@/lib/auth-store';
import { ApiClientError, apiFetch } from '@/lib/api-client';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function SessionRestoreNotice() {
  const searchParams = useSearchParams();
  if (searchParams.get('notice') !== 'session-restore') return null;

  return (
    <p className="rounded-lg border border-[#E7E9E3] bg-[#F7F5ED] px-3 py-2 text-xs leading-5 text-[#525D56]" role="status">
      We couldn&apos;t restore your previous session. Please sign in to continue.
    </p>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { setActiveRole, setActiveStudentId } = useSabeel();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid email and password, or use the Development Workspace Preview below.');
      return;
    }
    setError(null);

    if (!isMock) {
      setSubmitting(true);
      try {
        const data = await apiFetch<{
          accessToken: string;
          user: { id: string; email: string; role: UserRole; fullName: string };
        }>('/api/auth/login', {
          method: 'POST',
          body: { email: email.trim(), password },
          skipAuth: true,
          retry: false,
        });
        authStore.setToken(data.accessToken);
        authStore.setUser(data.user);
        const role = data.user?.role;
        if (role) setActiveRole(role);
        router.push(`/${role ?? 'student'}`);
        return;
      } catch (err: unknown) {
        authStore.clearToken();
        if (err instanceof ApiClientError) {
          setError(
            err.status === 401
              ? 'Invalid email or password.'
              : err.status === 400
              ? err.message
              : 'Sign-in failed. Please try again.'
          );
        } else {
          setError('Sign-in failed. Please try again.');
        }
        return;
      } finally {
        setSubmitting(false);
      }
    }

    if (email.toLowerCase().includes('teacher')) {
      setActiveRole('teacher');
      router.push('/teacher');
    } else if (email.toLowerCase().includes('admin')) {
      setActiveRole('admin');
      router.push('/admin');
    } else {
      setActiveRole('student');
      router.push('/student');
    }
  };

  const enterPreview = (role: UserRole, studentId?: string) => {
    setActiveRole(role);
    if (studentId) setActiveStudentId(studentId);
    router.push(`/${role}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-md mx-auto w-full px-4 py-12 space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Sign In to SABEEL
            </h1>
            <p className="text-sm text-[#737B75]">
              Access your Sabeelun Najaah student, teacher, or administrator workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Suspense fallback={null}>
              <SessionRestoreNotice />
            </Suspense>
            <FieldWrapper label="Email Address" htmlFor="login-email" required>
              <Input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@sabeelunnajaah.org"
              />
            </FieldWrapper>

            <FieldWrapper label="Password" htmlFor="login-password" required>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  aria-controls="login-password"
                  className="absolute inset-y-0 right-0 flex items-center justify-center px-3 text-[#737B75] hover:text-[#173D35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C6A66B]/50 rounded-r-lg"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FieldWrapper>

            {error && <p className="text-xs text-[#B42318] font-medium">{error}</p>}

            <div className="flex items-center justify-between text-xs">
              <Link
                href="/forgot-password"
                className="text-[#173D35] hover:underline underline-offset-2"
              >
                Forgot password?
              </Link>
              <Link
                href="/register"
                className="text-[#737B75] hover:text-[#173D35]"
              >
                Apply as a new student
              </Link>
            </div>

            <Button type="submit" className="w-full" loading={submitting} disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>
        </div>

        {/* Clearly labeled Development-Only Role Switcher */}
        {isMock && (
        <div className="bg-[#EFECE0] border border-[#D4D8CE] rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#173D35]">
            <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Development Preview — Not Real Authentication</span>
          </div>
          <p className="text-xs text-[#525D56] leading-relaxed">
            Jump directly into any role workspace to inspect layouts, batch independence, and
            mock workflows.
          </p>
          <div className="grid grid-cols-1 gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => enterPreview('student', 'student-abdullah')}
            >
              Student · Batch 03 (Weekly Thathbeet Active)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => enterPreview('student', 'student-salman')}
            >
              Student · Batch 04 (New Batch · Weekly Paused)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => enterPreview('teacher')}
            >
              Teacher / Reviewer Workspace
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="justify-start"
              onClick={() => enterPreview('admin')}
            >
              Administrator Workspace
            </Button>
          </div>
        </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
