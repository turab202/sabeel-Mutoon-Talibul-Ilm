import React from 'react';
import { cn } from '@/lib/utils';

export function ArabicTextBlock({
  text,
  title,
  sourceLabel,
  className,
  size = 'md',
}: {
  text: string;
  title?: string;
  sourceLabel?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass = {
    sm: 'text-lg leading-[2.05]',
    md: 'text-xl sm:text-2xl leading-[2.15]',
    lg: 'text-2xl sm:text-[28px] leading-[2.2]',
  }[size];

  return (
    <div
      className={cn(
        'bg-[#FAF8F2] border border-[#E7E9E3] rounded-xl p-5 sm:p-6',
        className
      )}
    >
      {(title || sourceLabel) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E7E9E3] text-xs text-[#737B75]">
          {title && <span className="font-medium text-[#202923]">{title}</span>}
          {sourceLabel && <span>{sourceLabel}</span>}
        </div>
      )}
      <p
        dir="rtl"
        lang="ar"
        className={cn(
          'font-arabic text-right text-[#17241E] select-text',
          sizeClass
        )}
      >
        {text}
      </p>
    </div>
  );
}
