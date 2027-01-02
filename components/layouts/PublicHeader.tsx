'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { PUBLIC_NAV_LINKS } from '@/config/navigation';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicBatches } from '@/hooks/public/usePublicBatches';

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data, isLoading } = usePublicBatches('enrolling');

  // Fetch the active published registration form slug so Apply Now links directly to it
  const [formSlug, setFormSlug] = useState<string | null>(null);
  useEffect(() => {
    fetch('/api/public/registration-forms')
      .then((r) => r.ok ? r.json() : null)
      .then((data: unknown) => {
        if (Array.isArray(data) && data.length > 0) {
          // Prefer new_admission over onboarding for the Apply Now CTA
          const admission = (data as { slug?: string; formType?: string }[]).find(
            (f) => f.formType === 'new_admission',
          );
          const target = admission ?? (data[0] as { slug?: string });
          if (target.slug) setFormSlug(target.slug);
        }
      })
      .catch(() => null);
  }, []);

  const hasOpenRegistration = (data?.length ?? 0) > 0;
  const ctaLabel = isLoading || !hasOpenRegistration ? 'Next Cohort Waitlist' : 'Apply Now';
  // Link directly to the form slug if available, otherwise fall back to /register
  const ctaHref = hasOpenRegistration && formSlug
    ? `/register/${formSlug}`
    : '/register';

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5ED]/95 backdrop-blur-sm border-b border-[#E7E9E3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <BrandMark href="/" />

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525D56]"
        >
          {PUBLIC_NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#173D35] ${
                  active ? 'text-[#173D35] underline underline-offset-4 decoration-[#C6A66B]' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <Link
            href={ctaHref}
            className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium hover:bg-[#12312A] transition-colors whitespace-nowrap shrink-0"
          >
            {ctaLabel}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-lg text-[#202923] hover:bg-[#EFECE0] transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-[#FFFFFF] border-b border-[#E7E9E3] px-4 py-4 space-y-2">
          {PUBLIC_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                pathname === item.href
                  ? 'bg-[#F7F5ED] text-[#173D35]'
                  : 'text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#202923]'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#E7E9E3]">
            <Link
              href={ctaHref}
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-2.5 rounded-lg bg-[#173D35] text-[#FFFFFF] text-sm font-medium"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
