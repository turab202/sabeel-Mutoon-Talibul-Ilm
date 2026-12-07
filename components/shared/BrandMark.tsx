import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function BrandMark({
  href = '/',
  className,
  showProgram = false,
}: {
  href?: string;
  className?: string;
  showProgram?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-baseline gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173D35]',
        className
      )}
    >
      <span className="font-display text-xl font-semibold tracking-tight text-[#173D35]">
        SABEEL
      </span>
      {showProgram && (
        <span className="text-xs text-[#737B75] font-normal">
          Sabeelun Najaah
        </span>
      )}
    </Link>
  );
}
