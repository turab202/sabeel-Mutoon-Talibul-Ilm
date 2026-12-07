import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';

export default function MethodologyPage() {
  const pillars = [
    {
      number: '01',
      title: 'Listening & Preparation',
      subtitle: 'Shaykh Audio Sharh & Verified Arabic Text',
      description:
        'Before memorizing new lines, students read the verified Arabic Matn with full harakaat, inspect photographed book pages when provided, and listen to the Shaykh’s recorded explanation to understand meanings and proofs.',
    },
    {
      number: '02',
      title: 'Daily Thathbeet (Reinforcement)',
      subtitle: 'Category A · Active Text Consolidation',
      description:
        'Students submit daily audio recordings reinforcing the recent sections of the Mutoon text they are currently studying, preventing newly memorized lines from fading.',
    },
    {
      number: '03',
      title: 'New Memorization',
      subtitle: 'Category B · Assigned Daily Portion',
      description:
        'Students record and submit their newly assigned lines for the day. Teachers review each audio submission, mark status (Accepted, Correction Needed, or Resubmission Required), and provide written corrective notes.',
    },
    {
      number: '04',
      title: 'Weekly Thathbeet (Conditional)',
      subtitle: 'Category C · Completed Mutoon Revision',
      description:
        'Weekly Thathbeet applies strictly when a batch has completed at least one prior Mutoon book and an instructor assigns revision. Newly commenced cohorts do not receive Weekly Thathbeet assignments.',
    },
    {
      number: '05',
      title: 'Weekly Group Recitals',
      subtitle: 'Live Zoom Circles Across Time Zones',
      description:
        'Students join their assigned small recital group each week via Zoom to recite assigned revision portions live with their teacher and peers, with schedules adapted clearly to student time zones.',
    },
    {
      number: '06',
      title: 'Oral & Written Examinations',
      subtitle: 'Zoom Oral Evaluation & Google Form Written Tests',
      description:
        'At book milestones, students complete scheduled 1-on-1 or panel oral recitation exams via Zoom alongside written comprehension exams administered through structured forms.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <header className="space-y-4 border-b border-[#E7E9E3] pb-8">
          <p className="text-xs font-medium text-[#737B75]">Sabeelun Najaah Methodology</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#173D35] tracking-tight text-balance">
            A disciplined cycle of study, audio submission, and guided revision.
          </h1>
          <p className="text-base text-[#525D56] max-w-3xl leading-relaxed">
            Every element of SABEEL mirrors how teachers and students in Sabeelun Najaah work
            together—from first listening to a Shaykh’s explanation through final oral and written
            examinations.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((pillar) => (
            <article
              key={pillar.number}
              className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-[#737B75]">
                <span className="font-mono-tabular font-medium text-[#173D35]">
                  {pillar.number}. {pillar.subtitle}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-[#202923]">{pillar.title}</h2>
              <p className="text-sm text-[#525D56] leading-relaxed">{pillar.description}</p>
            </article>
          ))}
        </div>

        <section className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#202923]">
              Ready to follow this study rhythm?
            </h2>
            <p className="text-sm text-[#737B75]">
              Explore the Mutoon texts taught across active batches or submit your student
              application.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/courses"
              className="inline-flex items-center h-10 px-4 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-sm font-medium text-[#173D35] hover:bg-[#F7F5ED] whitespace-nowrap"
            >
              Browse Courses
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center h-10 px-5 rounded-lg bg-[#173D35] text-sm font-medium text-[#FFFFFF] hover:bg-[#12312A] whitespace-nowrap"
            >
              Apply Now
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
