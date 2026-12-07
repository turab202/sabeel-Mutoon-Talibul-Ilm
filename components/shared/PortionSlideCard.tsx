'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Eye, Maximize2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ArabicTextBlock } from '@/components/ui/ArabicTextBlock';

function PortionSlideCanvas({
  arabicTitle,
  englishHeading,
  arabicText,
  photoUrl,
  portionLabel,
  expanded = false,
}: {
  arabicTitle: string;
  englishHeading?: string;
  arabicText: string;
  photoUrl?: string;
  portionLabel: string;
  expanded?: boolean;
}) {
  if (photoUrl) {
    return (
      <div
        className={`relative w-full rounded-xl overflow-hidden border border-[#2A2C29] bg-[#0C0D0C] ${
          expanded ? 'h-[65vh] min-h-[380px]' : 'h-72 sm:h-80'
        }`}
      >
        <Image
          src={photoUrl}
          alt={portionLabel}
          fill
          className="object-contain"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-[#2A2C29] bg-[#0C0D0C] text-[#FFFFFF] flex flex-col justify-between ${
        expanded ? 'p-7 sm:p-10 min-h-[360px]' : 'p-5 sm:p-6 min-h-[260px]'
      }`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#FFFFFF]/10 pb-3">
        <div className="text-left">
          <p className="text-[11px] font-semibold tracking-wider uppercase text-[#C6A66B]">
            {englishHeading ?? 'SABEELUN NAJAAH'}
          </p>
          <p className="text-[10px] text-[#A1A59F] mt-0.5">{portionLabel}</p>
        </div>
        <div className="text-right">
          <p
            dir="rtl"
            lang="ar"
            className={`font-arabic text-[#F7F5ED] ${
              expanded ? 'text-2xl' : 'text-lg sm:text-xl'
            }`}
          >
            {arabicTitle}
          </p>
        </div>
      </div>

      <div className="py-5 sm:py-6 flex items-center justify-center">
        <p
          dir="rtl"
          lang="ar"
          className={`font-arabic text-center text-[#FFFFFF] whitespace-pre-line ${
            expanded
              ? 'text-2xl sm:text-3xl leading-[2.3]'
              : 'text-xl sm:text-2xl leading-[2.15]'
          }`}
        >
          {arabicText}
        </p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#FFFFFF]/10 text-[10px] tracking-widest uppercase text-[#A1A59F]">
        <span>@SABEELUN_NAJAAH</span>
        <span>MUTOON TALIBUL ILM</span>
      </div>
    </div>
  );
}

export function PortionSlideCard({
  arabicTitle,
  englishHeading,
  arabicText,
  photoUrl,
  portionLabel,
}: {
  arabicTitle: string;
  englishHeading?: string;
  arabicText: string;
  photoUrl?: string;
  portionLabel: string;
}) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [textViewMode, setTextViewMode] = useState<'slide' | 'parchment'>('slide');

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#173D35]">
          1. Portion Photo / Matn Slide
        </span>
        <div className="flex items-center gap-2">
          {!photoUrl && (
            <button
              type="button"
              onClick={() =>
                setTextViewMode((m) => (m === 'slide' ? 'parchment' : 'slide'))
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4D8CE] bg-[#FFFFFF] text-[11px] font-medium text-[#525D56] hover:text-[#173D35] cursor-pointer"
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>{textViewMode === 'slide' ? 'Reading View' : 'Slide View'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4D8CE] bg-[#FFFFFF] text-[11px] font-medium text-[#173D35] hover:bg-[#FAF8F2] cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" aria-hidden="true" />
            <span>Enlarge</span>
          </button>
        </div>
      </div>

      {textViewMode === 'parchment' && !photoUrl ? (
        <ArabicTextBlock
          title={arabicTitle}
          sourceLabel={portionLabel}
          text={arabicText}
          size="lg"
        />
      ) : (
        <PortionSlideCanvas
          arabicTitle={arabicTitle}
          englishHeading={englishHeading}
          arabicText={arabicText}
          photoUrl={photoUrl}
          portionLabel={portionLabel}
        />
      )}

      <Modal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={portionLabel}
        description={arabicTitle}
      >
        <div className="space-y-4">
          <PortionSlideCanvas
            arabicTitle={arabicTitle}
            englishHeading={englishHeading}
            arabicText={arabicText}
            photoUrl={photoUrl}
            portionLabel={portionLabel}
            expanded
          />
          {photoUrl && arabicText && (
            <ArabicTextBlock
              title="Verified Arabic Transcript"
              text={arabicText}
              size="md"
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
