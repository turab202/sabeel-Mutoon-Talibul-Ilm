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
}: {
  pack: WeeklyPortionPack;
  batchCode?: string;
  matn?: MutoonBook;
  studentCtaHref?: string;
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

            {pack.explanationAudioTitle && (
              <AudioPlayer
                title={pack.explanationAudioTitle}
                subtitle={pack.bookPageReference ?? 'Recorded commentary'}
                durationSeconds={pack.explanationAudioDurationSeconds ?? 900}
                srcUrl={pack.explanationAudioUrl}
              />
            )}

            <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-4 space-y-1.5">
              {pack.bookPageReference && (
                <p className="text-xs font-medium text-[#173D35] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{pack.bookPageReference}</span>
                </p>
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
