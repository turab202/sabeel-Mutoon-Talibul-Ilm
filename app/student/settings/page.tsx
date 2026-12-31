'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Save } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentProfile } from '@/hooks/student/useStudentProfile';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const TIME_ZONE_OPTIONS = [
  'Europe/London (UTC+0)',
  'Asia/Riyadh (UTC+3)',
  'America/New_York (UTC-5)',
  'America/Toronto (UTC-5)',
  'Asia/Kuala_Lumpur (UTC+8)',
];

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

function SettingsForm({
  initialName,
  initialTimeZone,
  email,
  batchName,
  batchCode,
  batchLevel,
  enrolledAt,
  onSave,
}: {
  initialName: string;
  initialTimeZone: string;
  email: string;
  batchName: string;
  batchCode: string;
  batchLevel?: string;
  enrolledAt: string;
  onSave: (updates: { fullName: string; timeZone: string }) => void | Promise<void>;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [timeZone, setTimeZone] = useState(initialTimeZone);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      setError('Full name must be at least 3 characters.');
      return;
    }
    setError(null);
    try {
      await onSave({ fullName: fullName.trim(), timeZone });
      setSavedNotice('Profile and local time zone preferences updated.');
    } catch (saveError) {
      setSavedNotice(null);
      setError(
        saveError instanceof ApiClientError
          ? saveError.message
          : 'Your profile could not be saved. Please try again.'
      );
    }
  };

  return (
    <Card>
      <CardHeader
        title="Student Details"
        subtitle={`Enrolled in ${batchName} since ${enrolledAt}`}
      />

      <form onSubmit={handleSave} className="mt-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FieldWrapper
            label="Full Name"
            htmlFor="st-name"
            required
            error={error ?? undefined}
          >
            <Input
              id="st-name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setSavedNotice(null);
              }}
            />
          </FieldWrapper>

          <FieldWrapper
            label="Student Email"
            htmlFor="st-email"
            hint="Managed by Admissions Office"
          >
            <Input id="st-email" value={email} disabled />
          </FieldWrapper>

          <FieldWrapper
            label="Local Time Zone"
            htmlFor="st-tz"
            hint="Displayed on your dashboard, schedule, and recital pages."
          >
            <Select
              id="st-tz"
              value={timeZone}
              onChange={(e) => {
                setTimeZone(e.target.value);
                setSavedNotice(null);
              }}
            >
              {!TIME_ZONE_OPTIONS.includes(timeZone) && timeZone && (
                <option value={timeZone}>{timeZone}</option>
              )}
              <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
              <option value="Asia/Riyadh (UTC+3)">Asia/Riyadh (UTC+3)</option>
              <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
              <option value="America/Toronto (UTC-5)">America/Toronto (UTC-5)</option>
              <option value="Asia/Kuala_Lumpur (UTC+8)">Asia/Kuala_Lumpur (UTC+8)</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Assigned Cohort" htmlFor="st-batch">
            <Input
              id="st-batch"
              value={batchLevel ? `${batchCode} · ${batchLevel}` : batchCode}
              disabled
            />
          </FieldWrapper>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg px-3.5 py-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="flex justify-end">
          <Button type="submit">Save Preferences</Button>
        </div>
      </form>
    </Card>
  );
}

export default function StudentSettingsPage() {
  const { activeStudent, activeStudentBatch, updateStudentProfileMock } = useSabeel();
  const queryClient = useQueryClient();

  const profileQ = useStudentProfile({ enabled: !isMock });

  if (!isMock) {
    if (profileQ.error) {
      return <QueryError error={profileQ.error} onRetry={() => void profileQ.refetch()} />;
    }
    if (profileQ.isLoading) {
      return <QuerySkeleton text="Loading your profile…" variant="form" />;
    }
    const profile = profileQ.data;
    if (!profile) {
      return (
        <EmptyState
          title="Profile unavailable"
          description="Your student profile could not be loaded. Please retry from the error state or sign in again."
        />
      );
    }
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
          <p className="text-xs text-[#737B75]">Account &amp; Regional Alignment</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Profile &amp; Settings
          </h1>
          <p className="text-sm text-[#525D56]">
            Keep your name and local time zone accurate so recital schedules and exam windows
            match your region.
          </p>
        </div>

        <SettingsForm
          key={profile.id}
          initialName={profile.fullName}
          initialTimeZone={profile.timeZone}
          email={profile.email}
          batchName={profile.batchName}
          batchCode={profile.batchCode}
          enrolledAt={profile.enrolledAt}
          onSave={async (updates) => {
            await apiFetch('/api/student/profile', {
              method: 'PUT',
              body: { fullName: updates.fullName, timeZone: updates.timeZone },
            });
            await queryClient.invalidateQueries({ queryKey: ['student', 'profile'] });
          }}
        />
        <ChangePasswordForm />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Account &amp; Regional Alignment</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-[#525D56]">
          Keep your name and local time zone accurate so recital schedules and exam windows
          match your region.
        </p>
      </div>

      <SettingsForm
        key={activeStudent.id}
        initialName={activeStudent.fullName}
        initialTimeZone={activeStudent.timeZone}
        email={activeStudent.email}
        batchName={activeStudentBatch.name}
        batchCode={activeStudentBatch.code}
        batchLevel={activeStudentBatch.level}
        enrolledAt={activeStudent.enrolledAt}
        onSave={updateStudentProfileMock}
      />
      <ChangePasswordForm />
    </div>
  );
}
