export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { asc, eq } from 'drizzle-orm';
import { ArrowRight, BookOpen, Calendar, Headphones, Video } from 'lucide-react';
import { PublicHeader } from '@/components/layouts/PublicHeader';
import { PublicFooter } from '@/components/layouts/PublicFooter';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';
import { HomeAdmissionsSection, HomeHeroActions } from '@/components/home/HomeAdmissionsSection';
import { getDb, schema } from '@/lib/db';
import heroManuscriptImg from '@/src/assets/images/hero_mutoon_manuscript_1796207695732.jpg';
import studyLibraryImg from '@/src/assets/images/study_library_hall_1796207696542.jpg';
import mutoonPagesImg from '@/src/assets/images/mutoon_pages_detail_1796207696907.jpg';

export default async function HomePage() {
  const db = getDb();

  const [activeBatchRows, mutoonRows] = await Promise.all([
    db.select({ id: schema.batches.id }).from(schema.batches).where(eq(schema.batches.status, 'active')),
    db.select().from(schema.mutoonBooks).orderBy(asc(schema.mutoonBooks.createdAt)),
  ]);

  const featuredMatn = mutoonRows[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED] text-[#202923]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between py-2">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#737B75]">
                  <span className="font-medium text-[#173D35]">Sabeelun Najaah</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-arabic text-base text-[#173D35]" dir="rtl" lang="ar">
                    سبيل النجاح
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Mutoon Talibul Ilm</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-[#173D35] leading-[1.08] text-balance">
                  Structured Mutoon study, memorization, and revision in one place.
                </h1>

                <p className="text-base sm:text-lg text-[#525D56] max-w-2xl leading-relaxed">
                  SABEEL is the official digital learning platform for Sabeelun Najaah. It brings
                  Arabic Mutoon texts, Shaykh audio explanations, daily and weekly Thathbeet
                  recordings, group recitals, and examinations together into one
                  organized academic workflow.
                </p>

                <HomeHeroActions />
              </div>

              <div className="pt-8 mt-8 border-t border-[#E7E9E3] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#737B75]">
                <span>Already applied?</span>
                <Link
                  href="/status"
                  className="font-medium text-[#173D35] underline underline-offset-4 decoration-[#C6A66B] hover:text-[#12312A]"
                >
                  Check Application Status
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  href="/login"
                  className="font-medium text-[#173D35] underline underline-offset-4 decoration-[#C6A66B] hover:text-[#12312A]"
                >
                  Sign In or Preview Workspaces
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-full rounded-xl overflow-hidden border border-[#E7E9E3] bg-[#EFECE0]">
              <Image
                src={heroManuscriptImg}
                alt="Classical Arabic Islamic study books and bound Mutoon manuscripts on a wooden study desk"
                fill
                priority
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
          </div>

          {/* 4-column Program Overview Strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E7E9E3]">
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#737B75]">Curriculum Hierarchy</p>
              <p className="text-sm font-semibold text-[#202923]">Batch-Independent Tracks</p>
              <p className="text-xs text-[#737B75]">
                Each cohort follows its own Mutoon pace and schedule
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#737B75]">Active Cohorts</p>
              <p className="text-sm font-semibold text-[#202923] tabular-nums">
                {activeBatchRows.length} Active Batches
              </p>
              <p className="text-xs text-[#737B75]">
                Foundational, Intermediate, and Advanced stages
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#737B75]">Memorization Cycle</p>
              <p className="text-sm font-semibold text-[#202923]">Daily &amp; Weekly Thathbeet</p>
              <p className="text-xs text-[#737B75]">
                Audio submission tracking — participation counted, memorization verified at recitals
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#737B75]">Live &amp; Formal Checks</p>
              <p className="text-sm font-semibold text-[#202923]">Zoom Recitals &amp; Exams</p>
              <p className="text-xs text-[#737B75]">
                Time-zone aware weekly circles, oral &amp; written tests
              </p>
            </div>
          </div>
        </section>

        {/* Learning Workflow Section */}
        <section className="bg-[#FFFFFF] border-y border-[#E7E9E3] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <p className="text-xs font-medium text-[#737B75]">
                    How Sabeelun Najaah Works
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-[#173D35] tracking-tight text-balance">
                    Built around the authentic Mutoon study rhythm.
                  </h2>
                  <p className="text-sm sm:text-base text-[#525D56] leading-relaxed">
                    Instead of scattered messages and lost audio clips in group chats, SABEEL
                    organizes every step of the student and teacher workflow while keeping the
                    established methodology intact.
                  </p>
                </div>

                <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E7E9E3] bg-[#EFECE0]">
                  <Image
                    src={studyLibraryImg}
                    alt="Quiet Islamic learning library with tall wooden bookshelves and arched daylight windows"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular text-[#737B75]">01</span>
                    <BookOpen className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    01. Study Text &amp; Shaykh Audio
                  </h3>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    Access verified Arabic Mutoon text, annotated book page photographs, PDF
                    booklets, and recorded Shaykh audio explanations inside each lesson.
                  </p>
                </div>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular text-[#737B75]">02</span>
                    <Headphones className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    02. Daily Thathbeet &amp; New Lines
                  </h3>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    Record or upload separate audio submissions for Daily Thathbeet (reinforcing
                    current texts) and New Memorization. Submissions are counted as participation —
                    memorization is verified at the weekly live recital.
                  </p>
                </div>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular text-[#737B75]">03</span>
                    <Calendar className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    03. Conditional Weekly Thathbeet
                  </h3>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    Once a batch completes a Mutoon book, Weekly Thathbeet activates to revise
                    completed texts—never prematurely assigned to newly started cohorts.
                  </p>
                </div>

                <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-tabular text-[#737B75]">04</span>
                    <Video className="w-4 h-4 text-[#173D35]" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-[#202923]">
                    04. Group Recitals &amp; Examinations
                  </h3>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    Join weekly Zoom group recitals aligned to your local time zone, and complete
                    scheduled oral evaluations and written assessments.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Arabic RTL Mutoon Showcase */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {featuredMatn ? (
              <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <span>Sample Curriculum Text</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredMatn.discipline}</span>
                    <span aria-hidden="true">·</span>
                    <span>{featuredMatn.level}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#173D35]">
                    {featuredMatn.title}
                  </h2>
                  <p className="text-sm text-[#525D56] leading-relaxed">
                    Arabic learning materials are presented verbatim with full diacritical markings
                    (Harakaat) and proper right-to-left typography without altering or translating the
                    classical Arabic text.
                  </p>
                </div>

                <ArabicTextBlock
                  title={featuredMatn.arabicTitle}
                  sourceLabel={featuredMatn.arabicAuthor}
                  text={featuredMatn.sampleArabicExcerpt ?? ''}
                  size="md"
                />

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <span className="text-xs text-[#737B75] tabular-nums">
                    {mutoonRows.length} Core Mutoon Texts Cataloged
                  </span>
                  <Link
                    href="/courses"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#173D35] hover:underline underline-offset-4 decoration-[#C6A66B]"
                  >
                    <span>View All Courses &amp; Mutoon</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 sm:p-8 flex flex-col justify-center items-center space-y-4 text-center">
                <p className="text-sm text-[#737B75]">No curriculum texts have been added yet.</p>
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#173D35] hover:underline underline-offset-4 decoration-[#C6A66B]"
                >
                  <span>View All Courses &amp; Mutoon</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}

            <div className="lg:col-span-5 relative min-h-[280px] rounded-xl overflow-hidden border border-[#E7E9E3] bg-[#EFECE0]">
              <Image
                src={mutoonPagesImg}
                alt="Open classical Arabic book page showing crisp Arabic calligraphy on cream paper"
                fill
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <HomeAdmissionsSection />
      </main>

      <PublicFooter />
    </div>
  );
}
