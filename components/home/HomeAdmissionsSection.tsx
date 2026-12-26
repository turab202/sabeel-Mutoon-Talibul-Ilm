'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Bell, CalendarClock, Lock } from 'lucide-react';
import { usePublicBatches } from '@/hooks/public/usePublicBatches';

const DEFAULT_TEXTS = [
  'Nawaaqidhul Islam',
  "Al-Qawaa'id Al-Arba'",
  'Al-Usool Ath-Thalaathah',
  '40 Ahadith of Imam An-Nawawi',
];

export function HomeHeroActions() {
  const { data } = usePublicBatches('enrolling');
  const activeEnrolling = data?.[0];

  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      <Link
        href="/register"
        className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] transition-colors whitespace-nowrap shrink-0"
      >
        <span>
          {activeEnrolling
            ? `Apply for ${activeEnrolling.code}`
            : 'Join Next Batch Waitlist'}
        </span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>

      <Link
        href="/methodology"
        className="inline-flex items-center justify-center h-11 px-5 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-[#173D35] text-sm font-medium hover:bg-[#EFECE0] transition-colors whitespace-nowrap shrink-0"
      >
        Explore Learning Methodology
      </Link>
    </div>
  );
}

export function HomeAdmissionsSection() {
  const { data: enrollingData } = usePublicBatches('enrolling');
  const { data: activeData } = usePublicBatches('active');

  const openBatch = enrollingData?.[0];
  const activeCohorts = activeData ?? [];

  const audienceLabel =
    openBatch?.audienceRestriction === 'brothers_only'
      ? 'Brothers Only'
      : openBatch?.audienceRestriction === 'open'
      ? 'Open Enrollment'
      : 'Sisters Only';

  const textsToDisplay = openBatch?.curriculumTexts ?? DEFAULT_TEXTS;

  const bannerSrc = openBatch?.bannerImageUrl ?? '/assets/admissions/image_924a072e.png';
  const isExternalBanner = openBatch?.bannerImageUrl?.startsWith('http') ?? false;

  return (
    <>
      {/* Admissions Status Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {openBatch ? (
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 bg-[#FAF8F2] border-b lg:border-b-0 lg:border-r border-[#E7E9E3] p-6 flex items-center justify-center">
              <div className="relative w-full max-w-[320px] aspect-[3/4] rounded-lg overflow-hidden border border-[#E7E9E3] bg-[#FFFFFF]">
                <Image
                  src={bannerSrc}
                  alt={`Sabeelun Najaah registration banner for ${openBatch.name}`}
                  fill
                  referrerPolicy="no-referrer"
                  unoptimized={isExternalBanner}
                  className="object-contain"
                />
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                  <span className="font-medium text-[#1E6B4B]">Registration Open</span>
                  <span aria-hidden="true">·</span>
                  <span>{audienceLabel}</span>
                  {openBatch.registrationDeadline && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Deadline: {openBatch.registrationDeadline}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>@sabeelun_najaah</span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
                  {openBatch.name}
                </h2>

                <p className="text-sm text-[#525D56] leading-relaxed">
                  {openBatch.supervisors ? (
                    <>
                      Supervised by{' '}
                      <strong className="text-[#202923]">{openBatch.supervisors}</strong>, with
                      recorded lessons of{' '}
                      <strong className="text-[#202923]">Shaykh Sa&apos;eed Hassan</strong> and
                      written explanation of{' '}
                      <strong className="text-[#202923]">Shaykh Salih Al-Fawzan</strong>.
                    </>
                  ) : (
                    openBatch.summary
                  )}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5">
                    <p className="font-semibold text-[#173D35]">Texts Covered</p>
                    <ol className="space-y-1 text-[#525D56] list-decimal pl-4">
                      {textsToDisplay.map((txt) => (
                        <li key={txt}>{txt.replace(/^\d+\.\s*/, '')}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5">
                    <p className="font-semibold text-[#173D35]">Program Features</p>
                    <ul className="space-y-1 text-[#525D56] list-disc pl-4">
                      <li>Your memorization progress monitored</li>
                      <li>Weekly live recitals ({openBatch.timeZone})</li>
                      <li>Oral &amp; written exams per module</li>
                      <li>Certificate upon completion</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E7E9E3]">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] transition-colors"
                >
                  <span>Apply for {openBatch.code}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {(enrollingData?.length ?? 0) > 1 && (
                  <span className="text-xs text-[#737B75]">
                    +{(enrollingData?.length ?? 1) - 1} other batch open on registration page
                  </span>
                )}
                <Link
                  href="/courses"
                  className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-sm font-medium text-[#173D35] hover:bg-[#FAF8F2] transition-colors"
                >
                  View Full Curriculum
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[#E7E9E3] pb-5">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4690E]">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Admissions Window Closed · Classes In Session</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35] tracking-tight">
                  Registration Is Currently Closed
                </h2>
                <p className="text-sm text-[#525D56] max-w-2xl leading-relaxed">
                  Applications for the latest intake are now closed and enrolled batches have
                  commenced study. Register your interest on the waitlist to be notified when the
                  next cohort opens.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] transition-colors"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>Join Next Cohort Waitlist</span>
                </Link>
                <Link
                  href="/status"
                  className="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-sm font-medium text-[#173D35] hover:bg-[#FAF8F2] transition-colors"
                >
                  Check Existing Application
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {activeCohorts.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1"
                >
                  <div className="flex items-center justify-between text-[#737B75]">
                    <span className="font-mono-tabular">{b.code}</span>
                    <span className="inline-flex items-center gap-1 text-[#1E6B4B] font-medium">
                      <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                      In Progress
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#202923]">{b.name}</p>
                  <p className="text-[#737B75]">{b.level} · {b.timeZone}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Admission CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="bg-[#173D35] text-[#FFFFFF] rounded-xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              {openBatch
                ? `Begin structured study with ${openBatch.code}.`
                : 'Prepare for the next Sabeelun Najaah intake.'}
            </h2>
            <p className="text-sm sm:text-base text-[#E7E9E3] leading-relaxed">
              {openBatch
                ? `Submit an admission application for ${openBatch.name}, or verify the review status of an existing application.`
                : 'Registration is currently closed while active batches are in progress. Leave your details on our waitlist or track an existing application.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/register"
              className="inline-flex items-center justify-center h-11 px-6 rounded-lg bg-[#C6A66B] text-[#173D35] text-sm font-semibold hover:bg-[#D4B67D] transition-colors whitespace-nowrap shrink-0"
            >
              {openBatch ? 'Register as a Student' : 'Join Next Batch Waitlist'}
            </Link>
            <Link
              href="/status"
              className="inline-flex items-center justify-center h-11 px-5 rounded-lg border border-[#FFFFFF]/30 text-[#FFFFFF] text-sm font-medium hover:bg-[#FFFFFF]/10 transition-colors whitespace-nowrap shrink-0"
            >
              Check Status
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
