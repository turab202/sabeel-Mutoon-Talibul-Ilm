'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';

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
  batchLevel: string;
  enrolledAt: string;
  onSave: (updates: { fullName: string; timeZone: string }) => void;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [timeZone, setTimeZone] = useState(initialTimeZone);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      setError('Full name must be at least 3 characters.');
      return;
    }
    setError(null);
    onSave({ fullName: fullName.trim(), timeZone });
    setSavedNotice('Profile and local time zone preferences updated for this session.');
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
              <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
              <option value="Asia/Riyadh (UTC+3)">Asia/Riyadh (UTC+3)</option>
              <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
              <option value="America/Toronto (UTC-5)">America/Toronto (UTC-5)</option>
              <option value="Asia/Kuala_Lumpur (UTC+8)">Asia/Kuala_Lumpur (UTC+8)</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Assigned Cohort" htmlFor="st-batch">
            <Input id="st-batch" value={`${batchCode} · ${batchLevel}`} disabled />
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
    </div>
  );
}
