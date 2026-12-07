import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { MOCK_PROGRAM } from '@/services/mock/data';

export default function AboutPage() {
  const hierarchy = [
    { step: '01. Program', detail: 'Sabeelun Najaah — overarching educational framework and academic standards.' },
    { step: '02. Batch', detail: 'Independent student cohorts with dedicated teachers, start dates, time zones, and Mutoon pace.' },
    { step: '03. Course', detail: 'Structured study modules pairing a Mutoon text with assigned teachers and progress tracking.' },
    { step: '04. Mutoon / Book', detail: 'Classical Arabic texts rendered in full RTL script alongside verified PDFs and book photos.' },
    { step: '05. Lessons & Materials', detail: 'Focused study units containing Shaykh audio explanations and assigned line portions.' },
    { step: '06. Assignments & Assessments', detail: 'Daily Thathbeet, New Memorization, conditional Weekly Thathbeet, recitals, and exams.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <header className="space-y-4 border-b border-[#E7E9E3] pb-8">
          <div className="flex items-center gap-2 text-xs text-[#737B75]">
            <span>About the Program</span>
            <span aria-hidden="true">·</span>
            <span className="font-arabic text-sm text-[#173D35]" dir="rtl" lang="ar">
              {MOCK_PROGRAM.arabicName}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#173D35] tracking-tight text-balance">
            {MOCK_PROGRAM.name}
          </h1>
          <p className="text-base text-[#525D56] max-w-3xl leading-relaxed">
            {MOCK_PROGRAM.description}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-semibold text-[#202923]">
              Why SABEEL Was Built
            </h2>
            <p className="text-sm text-[#525D56] leading-relaxed">
              Sabeelun Najaah has historically coordinated Mutoon study, Shaykh audio explanations,
              book photographs, daily memorization audio clips, and group recital announcements
              across multiple WhatsApp groups. As student batches grew across time zones, critical
              materials and teacher corrections became difficult to track.
            </p>
            <p className="text-sm text-[#525D56] leading-relaxed">
              SABEEL preserves the exact teaching methodology of Sabeelun Najaah while bringing
              lessons, audio submissions, teacher reviews, recitals, and examinations into one
              structured environment.
            </p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-semibold text-[#202923]">
              Independent Batch Governance
            </h2>
            <p className="text-sm text-[#525D56] leading-relaxed">
              Every cohort in Sabeelun Najaah operates independently. Batches may study different
              Mutoon texts, progress through the same Matn at different stages, follow distinct
              weekly submission deadlines, and participate in separate recital circles.
            </p>
            <p className="text-sm text-[#525D56] leading-relaxed">
              Weekly revision of completed books (Weekly Thathbeet) is enabled only for batches that
              have completed at least one Mutoon text and received an assigned revision schedule.
            </p>
          </div>
        </section>

        <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#173D35]">
              Academic Structure
            </h2>
            <p className="text-sm text-[#737B75] mt-1">
              Six-layer educational model supporting multiple concurrent cohorts over time.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {hierarchy.map((item) => (
              <div
                key={item.step}
                className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg p-4 space-y-1.5"
              >
                <p className="text-sm font-semibold text-[#173D35]">{item.step}</p>
                <p className="text-xs text-[#525D56] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/courses"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] transition-colors"
          >
            View Mutoon &amp; Courses
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-[#173D35] text-sm font-medium hover:bg-[#EFECE0] transition-colors"
          >
            Apply for Upcoming Batch
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
