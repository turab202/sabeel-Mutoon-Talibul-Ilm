'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, KeyRound, Save } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input } from '@/components/ui/Input';
import { apiFetch, ApiClientError } from '@/lib/api-client';

export default function AdminAccountPage() {
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setFormError('All fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      setFormError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setNotice('Password changed. Signing you out…');
      await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
      router.push('/login');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setFormError(err.message);
      } else {
        setFormError('An unexpected error occurred.');
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Security</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Account Settings</h1>
        <p className="text-sm text-[#525D56]">
          Change the password used to sign in to the Sabeelun Najaah admin workspace.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <Card>
        <CardHeader
          title="Change Password"
          subtitle="Enter your current password then choose a new one with at least 8 characters"
          action={<KeyRound className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
        />

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {formError && (
            <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldWrapper label="Current Password" htmlFor="acct-current">
              <Input
                id="acct-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </FieldWrapper>
            <FieldWrapper label="New Password" htmlFor="acct-new">
              <Input
                id="acct-new"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </FieldWrapper>
            <FieldWrapper label="Confirm New Password" htmlFor="acct-confirm">
              <Input
                id="acct-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </FieldWrapper>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-[#E7E9E3]">
            <Button type="submit" variant="secondary" size="sm" loading={submitting} disabled={submitting}>
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? 'Saving…' : 'Change Password'}</span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
