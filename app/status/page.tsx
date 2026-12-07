'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { registrationService } from '@/services/api/registrationService';

function StatusLookupContent() {
  const searchParams = useSearchParams();
  const { applications } = useSabeel();
  const initialRef = searchParams.get('ref') ?? 'SN-2026-0418';
  const [query, setQuery] = useState(initialRef);
  const [submittedQuery, setSubmittedQuery] = useState(initialRef);

  const result = registrationService.findApplication(applications, submittedQuery);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(query);
  };

  return (
    <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-3 border-b border-[#E7E9E3] pb-6">
        <p className="text-xs font-medium text-[#737B75]">Admissions Lookup</p>
        <h1 className="font-display text-3xl font-semibold text-[#173D35] tracking-tight">
          Registration &amp; Application Status
        </h1>
        <p className="text-sm text-[#525D56]">
          Enter your application reference code (for example, <span className="font-mono-tabular">SN-2026-0418</span>) or the email used during registration.
        </p>
      </header>

      <form onSubmit={handleSearch} className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#737B75] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Reference ID (SN-2026-XXXX) or email"
              className="pl-10"
            />
          </div>
          <Button type="submit">Check Status</Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
          <span>Sample records:</span>
          {applications.slice(0, 3).map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                setQuery(app.referenceCode);
                setSubmittedQuery(app.referenceCode);
              }}
              className="font-mono-tabular text-[#173D35] underline underline-offset-2 hover:text-[#12312A] cursor-pointer"
            >
              {app.referenceCode}
            </button>
          ))}
        </div>
      </form>

      {result ? (
        <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[#E7E9E3]">
            <div>
              <p className="text-xs font-mono-tabular text-[#737B75]">
                Reference {result.referenceCode} · Submitted {result.submittedAt}
              </p>
              <h2 className="text-xl font-semibold text-[#202923] mt-1">
                {result.fullName}
              </h2>
            </div>
            <StatusBadge status={result.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div>
              <p className="text-xs text-[#737B75]">Email</p>
              <p className="text-[#202923] font-medium mt-0.5">{result.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Country &amp; Time Zone</p>
              <p className="text-[#202923] font-medium mt-0.5">
                {result.country}
                {result.nationality ? ` (${result.nationality})` : ''} · {result.timeZone}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Target / Assigned Batch</p>
              <p className="text-[#202923] font-medium mt-0.5">
                {result.assignedBatchName ?? 'Pending placement assignment'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#737B75]">Recital Group &amp; Commitment</p>
              <p className="text-[#202923] font-medium mt-0.5">
                {result.recitalGroupPreference
                  ? `${result.recitalGroupPreference.replace('_', ' ').toUpperCase()} · `
                  : ''}
                {result.weeklyCommitmentHours}
              </p>
            </div>
          </div>

          {result.reviewerNotes && (
            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1">
              <p className="text-xs font-medium text-[#173D35]">Academic Office Notes</p>
              <p className="text-sm text-[#525D56] leading-relaxed">{result.reviewerNotes}</p>
            </div>
          )}
        </section>
      ) : (
        <EmptyState
          title="No matching application found"
          description="Verify your reference code or email address, or submit a new registration application."
          action={
            <Link
              href="/register"
              className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium"
            >
              New Registration
            </Link>
          }
        />
      )}
    </main>
  );
}

export default function StatusPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <Suspense fallback={<div className="flex-1 max-w-3xl mx-auto w-full px-4 py-12" />}>
        <StatusLookupContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
