'use client';

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { usePublicBatches } from '@/hooks/public/usePublicBatches';
import { usePublicMutoon } from '@/hooks/public/usePublicMutoon';
import type { ApiBatch } from '@/types/api';

function weeklyEnabled(b: ApiBatch): boolean {
  return b.weeklyThathbeetOverride !== 'disabled';
}

export default function CoursesPage() {
  const batchesQ = usePublicBatches('all');
  const mutoonQ = usePublicMutoon();

  const chrome = (content: React.ReactNode) => (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12">
        {content}
      </main>
      <PublicFooter />
    </div>
  );

  if (batchesQ.isLoading || mutoonQ.isLoading) {
    return chrome(
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-[#E7E9E3] rounded w-1/3" />
        <div className="h-4 bg-[#E7E9E3] rounded w-2/3" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 bg-[#E7E9E3] rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-48 bg-[#E7E9E3] rounded-xl" />
          ))}
        </div>
      </div>,
    );
  }

  if (batchesQ.error || mutoonQ.error) {
    return chrome(
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <p className="text-sm text-[#737B75]">
          {(batchesQ.error as Error)?.message ?? (mutoonQ.error as Error)?.message ?? 'Failed to load page data.'}
        </p>
        <button
          onClick={() => {
            batchesQ.refetch();
            mutoonQ.refetch();
          }}
          className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A]"
        >
          Retry
        </button>
      </div>,
    );
  }

  const batches = batchesQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <header className="space-y-4 border-b border-[#E7E9E3] pb-8">
          <p className="text-xs font-medium text-[#737B75]">Curriculum &amp; Mutoon Catalog</p>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#173D35] tracking-tight">
                Courses &amp; Classical Mutoon
              </h1>
              <p className="text-sm sm:text-base text-[#525D56] max-w-2xl">
                Each Sabeelun Najaah batch progresses through four classical texts in Aqeedah and
                Hadith according to the Mutoon Talib Al-&apos;Ilm Level 1 sequence.
              </p>
            </div>
          </div>
        </header>

        {/* Level 1 Program Sequence Note */}
        <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#173D35]">
              Mutoon Talib Al-&apos;Ilm — Level 1 Sequence
            </h2>
            <span className="text-xs text-[#737B75]">
              Supervised by Ustadha Umm Hudhayfah &amp; Ustadha Umm Abdullah
            </span>
          </div>
          <p className="text-sm text-[#525D56]">
            Level 1 students study recorded lectures of{' '}
            <strong className="text-[#202923]">Shaykh Sa&apos;eed Hassan</strong> alongside the
            written explanation of{' '}
            <strong className="text-[#202923]">Shaykh Salih Al-Fawzan</strong>, progressing
            sequentially after passing oral and written module exams:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 text-xs">
            {[
              '1. Nawaaqidhul Islam (Nullifiers of Islam)',
              "2. Al-Qawaa'id Al-Arba' (Four Principles)",
              '3. Al-Usool Ath-Thalaathah (Three Principles)',
              '4. 40 Ahadith of Imam An-Nawawi',
            ].map((item) => (
              <div
                key={item}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3.5 py-2.5 font-medium text-[#202923]"
              >
                {item}
              </div>
            ))}
          </div>
        </section>

        {/* Active Batches Summary */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[#202923]">Active &amp; Enrolling Cohorts</h2>
          {batches.length === 0 ? (
            <p className="text-sm text-[#737B75]">No cohorts available at this time.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {batches.map((batch) => (
                <div
                  key={batch.id}
                  className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular text-[#737B75]">{batch.code}</span>
                    <StatusBadge status={batch.status} />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[#202923]">{batch.name}</h3>
                    <p className="font-arabic text-sm text-[#173D35] mt-1" dir="rtl" lang="ar">
                      {batch.arabicName}
                    </p>
                  </div>
                  <p className="text-xs text-[#525D56] leading-relaxed">{batch.summary}</p>
                  <div className="pt-2 border-t border-[#E7E9E3] text-xs text-[#737B75] space-y-1">
                    <p>Time Zone: {batch.timeZone}</p>
                    <p>
                      Weekly Thathbeet:{' '}
                      <span className="font-medium text-[#202923]">
                        {weeklyEnabled(batch) ? 'Active (completed Mutoon)' : 'Paused (new batch)'}
                      </span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Mutoon List */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#202923]">
              Mutoon Texts ({mutoon.length})
            </h2>
          </div>

          {mutoon.length === 0 ? (
            <p className="text-sm text-[#737B75]">No Mutoon texts have been added yet.</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {mutoon.map((matn) => (
                <article
                  key={matn.id}
                  className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737B75]">
                      <span>
                        {matn.discipline} · {matn.level}
                      </span>
                      <span className="font-mono-tabular">
                        {matn.totalSections} sections · {matn.totalLinesOrItems} items
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-[#173D35]">
                        {matn.title}
                      </h3>
                      <span className="font-arabic text-lg text-[#173D35]" dir="rtl" lang="ar">
                        {matn.arabicTitle}
                      </span>
                    </div>

                    <p className="text-xs text-[#737B75]">Author: {matn.author}</p>
                    <p className="text-sm text-[#525D56] leading-relaxed">{matn.summary}</p>
                  </div>

                  <ArabicTextBlock
                    text={matn.sampleArabicExcerpt ?? ''}
                    sourceLabel={matn.arabicAuthor}
                    size="sm"
                  />
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#202923]">
              {batches.some((b) => b.status === 'enrolling')
                ? 'Apply for Placement in an Open Cohort'
                : 'Admissions Currently Closed — Join Waitlist'}
            </h2>
            <p className="text-sm text-[#737B75]">
              {batches.some((b) => b.status === 'enrolling')
                ? 'Our academic team reviews your Arabic reading fluency and prior Mutoon background.'
                : 'Active batches are currently in session. Register your interest to be notified when the next intake opens.'}
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0"
          >
            {batches.some((b) => b.status === 'enrolling')
              ? 'Start Registration'
              : 'Join Next Cohort Waitlist'}
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
