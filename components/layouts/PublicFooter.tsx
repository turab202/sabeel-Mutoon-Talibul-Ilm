import React from 'react';
import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';

export function PublicFooter() {
  return (
    <footer className="bg-[#FFFFFF] border-t border-[#E7E9E3] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#E7E9E3]">
          <div className="md:col-span-5 space-y-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-xl font-semibold text-[#173D35]">
                {SITE_CONFIG.platformName}
              </span>
              <span className="text-sm text-[#737B75]">{SITE_CONFIG.programName}</span>
              <span className="font-arabic text-base text-[#173D35]" dir="rtl" lang="ar">
                {SITE_CONFIG.programNameArabic}
              </span>
            </div>
            <p className="text-sm text-[#737B75] max-w-md leading-relaxed">
              {SITE_CONFIG.description}
            </p>
            <p className="break-words text-xs text-[#737B75]">
              Academic Cycle: {SITE_CONFIG.academicYear} · {SITE_CONFIG.contactEmail} ·
              @sabeelun_najaah
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#202923]">Program</h3>
            <ul className="space-y-2 text-sm text-[#737B75]">
              <li>
                <Link href="/about" className="hover:text-[#173D35] transition-colors">
                  About Sabeelun Najaah
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="hover:text-[#173D35] transition-colors">
                  Learning Methodology
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-[#173D35] transition-colors">
                  Mutoon & Courses
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#202923]">Admissions</h3>
            <ul className="space-y-2 text-sm text-[#737B75]">
              <li>
                <Link href="/register" className="hover:text-[#173D35] transition-colors">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link href="/status" className="hover:text-[#173D35] transition-colors">
                  Application Status
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#173D35] transition-colors">
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#202923]">Dev Preview</h3>
            <ul className="space-y-2 text-sm text-[#737B75]">
              <li>
                <Link href="/student" className="hover:text-[#173D35] transition-colors">
                  Student Workspace
                </Link>
              </li>
              <li>
                <Link href="/teacher" className="hover:text-[#173D35] transition-colors">
                  Teacher Workspace
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#173D35] transition-colors">
                  Admin Workspace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#737B75]">
          <p>SABEEL · Official Learning Platform for Sabeelun Najaah</p>
          <p>English Interface · Arabic RTL Mutoon Support</p>
        </div>
      </div>
    </footer>
  );
}
