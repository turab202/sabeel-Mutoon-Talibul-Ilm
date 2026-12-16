'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Headphones, MessageSquareText } from 'lucide-react';
import { MutoonBook, WeeklyPortionPack } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { AudioPlayer } from '@/components/shared/AudioPlayer';
import { PortionSlideCard } from '@/components/shared/PortionSlideCard';

export function WeeklyPortionPackCard({
  pack,
  batchCode,
  matn,
  studentCtaHref,
  storageAudioPlaceholders = false,
}: {
  pack: WeeklyPortionPack;
  batchCode?: string;
  matn?: MutoonBook;
  studentCtaHref?: string;
  /** Real API rows carry storage keys, not playable URLs — render titles/durations only. */
  storageAudioPlaceholders?: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title={pack.title}
        subtitle={`${batchCode ? `${batchCode} · ` : ''}Week ${pack.weekNumber} · ${
          matn?.title ?? 'Assigned Mutoon'
        } · Pushed by ${pack.teacherName} on ${pack.publishedAt}`}
        action={
          <span className="inline-flex items-center px-2.5 py-1 rounded bg-[#EFF7F3] border border-[#C2DFD2] text-xs font-mono-tabular font-medium text-[#1E6B4B]">
            Week {pack.weekNumber} Pack
          </span>
        }
      />

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6">
          <PortionSlideCard
            arabicTitle={matn?.arabicTitle ?? 'المتن المقرر'}
            englishHeading={pack.englishBookHeading ?? matn?.title.toUpperCase()}
            arabicText={pack.arabicTextSlide}
            photoUrl={pack.photoUrl}
            portionLabel={pack.portionLabel}
          />
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#173D35] flex items-center gap-1.5">
              <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>2. Matn Recited Audio</span>
            </p>
            <AudioPlayer
              title={pack.audioTitle}
              subtitle={`Matn recitation with Harakaat · ${pack.teacherName}`}
              durationSeconds={pack.audioDurationSeconds}
              srcUrl={pack.audioUrl}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#173D35] flex items-center gap-1.5">
              <MessageSquareText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>3. Explanation of the Shaykh (Sharh)</span>
            </p>

            {storageAudioPlaceholders && pack.explanationAudioTitle && !pack.explanationAudioUrl && (
              <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl px-4 py-3">
                <p className="text-sm font-medium text-[#202923]">
                  {pack.explanationAudioTitle}
                </p>
                <p className="text-xs text-[#737B75] mt-0.5 font-mono-tabular">
                  Recorded explanation · {pack.explanationAudioDurationSeconds ?? 900}s (streaming
                  upload pending)
                </p>
              </div>
            )}

            {pack.explanationAudioTitle && pack.explanationAudioUrl && (
              (() => {
                const isYoutube = /youtube\.com|youtu\.be/.test(pack.explanationAudioUrl);
                return isYoutube ? (
                  <a
                    href={pack.explanationAudioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 w-full rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] px-4 py-3 text-sm font-medium text-[#173D35] hover:bg-[#FAF8F2] transition-colors"
                  >
                    <svg className="w-4 h-4 shrink-0 text-[#FF0000]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/>
                    </svg>
                    <span className="truncate">{pack.explanationAudioTitle}</span>
                    <span className="ml-auto text-xs text-[#737B75] shrink-0">Watch on YouTube →</span>
                  </a>
                ) : (
                  <AudioPlayer
                    title={pack.explanationAudioTitle}
                    subtitle={pack.bookPageReference ?? 'Recorded commentary'}
                    durationSeconds={pack.explanationAudioDurationSeconds ?? 900}
                    srcUrl={pack.explanationAudioUrl}
                  />
                );
              })()
            )}

            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-1.5">
              {pack.bookPageReference && (
                (() => {
                  const isPdf = pack.bookPageReference.startsWith('blob:') ||
                    pack.bookPageReference.toLowerCase().endsWith('.pdf') ||
                    pack.bookPageReference.includes('/pdf') ||
                    pack.bookPageReference.startsWith('https') && pack.bookPageReference.includes('.pdf');
                  return isPdf ? (
                    <a
                      href={pack.bookPageReference}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-medium text-[#173D35] hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#B4690E]" aria-hidden="true" />
                      <span>Open Book Pages (PDF)</span>
                      <span className="text-[#737B75]">↗</span>
                    </a>
                  ) : (
                    <p className="text-xs font-medium text-[#173D35] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{pack.bookPageReference}</span>
                    </p>
                  );
                })()
              )}
              <p className="text-sm text-[#202923] leading-relaxed">
                {pack.explanationNotes}
              </p>
            </div>
          </div>

          {studentCtaHref && (
            <div className="pt-1 flex justify-end">
              <Link
                href={studentCtaHref}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
              >
                <span>Practice &amp; Submit Recording</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
