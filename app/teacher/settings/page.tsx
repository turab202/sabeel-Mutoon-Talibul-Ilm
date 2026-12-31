'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, KeyRound, Save, User } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { useTeacherProfile } from '@/hooks/teacher/useTeacherProfile';

const TIME_ZONE_OPTIONS = [
  'Europe/London (UTC+0)',
  'Asia/Riyadh (UTC+3)',
  'America/New_York (UTC-5)',
  'America/Toronto (UTC-5)',
  'Asia/Kuala_Lumpur (UTC+8)',
  'Asia/Karachi (UTC+5)',
  'Asia/Dubai (UTC+4)',
  'America/Chicago (UTC-6)',
  'America/Los_Angeles (UTC-8)',
  'Australia/Sydney (UTC+11)',
];

function ProfileForm({
  initialName,
  initialTitle,
  initialTimeZone,
  email,
  onSave,
}: {
  initialName: string;
  initialTitle: string;
  initialTimeZone: string;
  email: string;
  onSave: (updates: { fullName: string; title: string; timeZone: string }) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [title, setTitle] = useState(initialTitle);
  const [timeZone, setTimeZone] = useState(initialTimeZone);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      setError('Full name must be at least 3 characters.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Title must be at least 2 characters.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({ fullName: fullName.trim(), title: title.trim(), timeZone });
      setNotice('Profile updated successfully.');
    } catch (saveError) {
      setError(
        saveError instanceof ApiClientError
          ? saveError.message
          : 'Your profile could not be saved. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Teacher Profile"
        subtitle="Update your display name, title, and local time zone"
        action={<User className="w-4 h-4 text-[#173D35]" aria-hidden="true" />}
      />
      <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-4">
        {error && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="Full Name" htmlFor="tp-name" required>
            <Input
              id="tp-name"
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); setNotice(null); }}
            />
          </FieldWrapper>
          <FieldWrapper label="Teacher Email" htmlFor="tp-email" hint="Managed by Admissions Office">
            <Input id="tp-email" value={email} disabled />
          </FieldWrapper>
          <FieldWrapper label="Title / Honorific" htmlFor="tp-title" required hint="e.g. Ustadha, Shaykh, Teacher">
            <Input
              id="tp-title"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setNotice(null); }}
              placeholder="e.g. Ustadha"
            />
          </FieldWrapper>
          <FieldWrapper label="Local Time Zone" htmlFor="tp-tz" hint="Used for scheduling and recital display.">
            <Select
              id="tp-tz"
              value={timeZone}
              onChange={(e) => { setTimeZone(e.target.value); setNotice(null); }}
            >
              {!TIME_ZONE_OPTIONS.includes(timeZone) && timeZone && (
                <option value={timeZone}>{timeZone}</option>
              )}
              {TIME_ZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </Select>
          </FieldWrapper>
        </div>
        <div className="flex justify-end pt-2 border-t border-[#E7E9E3]">
          <Button type="submit" loading={saving} disabled={saving}>
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving…' : 'Save Profile'}</span>
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ChangePasswordForm() {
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
      setFormError(err instanceof ApiClientError ? err.message : 'An unexpected error occurred.');
      setSubmitting(false);
    }
  };

  return (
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
        {notice && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FieldWrapper label="Current Password" htmlFor="pw-current">
            <Input id="pw-current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          </FieldWrapper>
          <FieldWrapper label="New Password" htmlFor="pw-new">
            <Input id="pw-new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
          </FieldWrapper>
          <FieldWrapper label="Confirm New Password" htmlFor="pw-confirm">
            <Input id="pw-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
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
  );
}

export default function TeacherSettingsPage() {
  const queryClient = useQueryClient();
  const profileQ = useTeacherProfile();

  if (profileQ.isLoading) {
    return <QuerySkeleton text="Loading your profile…" variant="form" />;
  }
  if (profileQ.error) {
    return <QueryError error={profileQ.error} onRetry={() => void profileQ.refetch()} />;
  }
  const profile = profileQ.data;
  if (!profile) {
    return (
      <EmptyState
        title="Profile unavailable"
        description="Your teacher profile could not be loaded. Please retry or sign in again."
      />
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Account &amp; Preferences</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Profile &amp; Settings</h1>
        <p className="text-sm text-[#525D56]">
          Keep your name, title, and time zone accurate so recital schedules and student-facing
          information stay up to date.
        </p>
      </div>

      <ProfileForm
        key={profile.id}
        initialName={profile.fullName}
        initialTitle={profile.title}
        initialTimeZone={profile.timeZone}
        email={profile.email}
        onSave={async (updates) => {
          await apiFetch('/api/teacher/profile', {
            method: 'PUT',
            body: updates,
          });
          await queryClient.invalidateQueries({ queryKey: ['teacher', 'profile'] });
        }}
      />

      <ChangePasswordForm />
    </div>
  );
}
