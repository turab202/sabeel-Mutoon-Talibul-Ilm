'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AudioLines,
  Award,
  BarChart3,
  Bell,
  BookCheck,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  Headphones,
  History,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Megaphone,
  Menu,
  MessageSquareText,
  Mic,
  Repeat,
  Settings,
  TrendingUp,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ROLE_META, WORKSPACE_NAVIGATION } from '@/config/navigation';
import { UserRole } from '@/types/domain';
import { DevRoleSwitcher } from '@/components/shared/DevRoleSwitcher';
import { useSabeel } from '@/features/authentication/SabeelProvider';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  AudioLines,
  Award,
  BarChart3,
  Bell,
  BookCheck,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Headphones,
  History,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Megaphone,
  MessageSquareText,
  Mic,
  Repeat,
  Settings,
  TrendingUp,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
  Video,
};

export function WorkspaceShell({
  role,
  pageTitle,
  children,
}: {
  role: UserRole;
  pageTitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { setActiveRole, activeStudent, activeStudentBatch, activeTeacher, notifications } =
    useSabeel();

  useEffect(() => {
    setActiveRole(role);
  }, [role, setActiveRole]);

  const navItems = WORKSPACE_NAVIGATION[role];
  const currentNav = navItems.find((item) => item.href === pathname);
  const resolvedTitle = pageTitle ?? currentNav?.label ?? ROLE_META[role].label;
  const unreadCount = notifications.filter(
    (n) => n.recipientRole === role && !n.read
  ).length;

  const sections = Array.from(new Set(navItems.map((n) => n.section ?? 'General')));

  const identityName =
    role === 'student'
      ? activeStudent.fullName
      : role === 'teacher'
      ? activeTeacher.fullName
      : ROLE_META.admin.defaultUser;

  const identitySub =
    role === 'student'
      ? `${activeStudentBatch.code} · ${activeStudent.timeZone}`
      : role === 'teacher'
      ? `${activeTeacher.assignedBatchIds.length} assigned batches`
      : 'Program Administration';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E7E9E3]">
      <div className="px-5 py-5 border-b border-[#E7E9E3]">
        <Link href="/" className="inline-flex items-baseline gap-2">
          <span className="font-display text-xl font-semibold text-[#173D35]">SABEEL</span>
          <span className="text-xs text-[#737B75]">Sabeelun Najaah</span>
        </Link>
        <div className="mt-3 pt-3 border-t border-[#E7E9E3]">
          <p className="text-xs font-medium text-[#173D35]">{ROLE_META[role].label} Workspace</p>
          <p className="text-xs text-[#202923] font-medium mt-1 truncate">{identityName}</p>
          <p className="text-[11px] text-[#737B75] truncate">{identitySub}</p>
        </div>
      </div>

      <nav aria-label={`${role} navigation`} className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sections.map((section) => {
          const items = navItems.filter((n) => (n.section ?? 'General') === section);
          return (
            <div key={section} className="space-y-1">
              <p className="px-3 text-[11px] font-medium text-[#737B75]">{section}</p>
              {items.map((item) => {
                const Icon = ICON_MAP[item.iconName] ?? LayoutDashboard;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                      active
                        ? 'bg-[#173D35] text-[#FFFFFF] font-medium'
                        : 'text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#202923]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.label === 'Notifications' && unreadCount > 0 && (
                      <span
                        className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-[#FFFFFF]/20 text-[#FFFFFF]'
                            : 'bg-[#EFECE0] text-[#173D35]'
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E7E9E3]">
        <Link
          href="/"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#173D35] transition-colors"
        >
          <span>Public Program Site</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED]">
      <DevRoleSwitcher />

      <div className="flex-1 flex min-h-0">
        <aside className="hidden lg:block w-[264px] shrink-0">{SidebarContent}</aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#202923]/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative w-72 max-w-[85vw] h-full z-10">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close workspace navigation"
                className="absolute top-4 right-3 p-1.5 rounded-lg text-[#737B75] hover:bg-[#F7F5ED]"
              >
                <X className="w-4 h-4" />
              </button>
              {SidebarContent}
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="bg-[#FFFFFF] border-b border-[#E7E9E3] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open workspace navigation"
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#202923] hover:bg-[#F7F5ED] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="text-[#737B75] whitespace-nowrap shrink-0">SABEEL</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#737B75] shrink-0" aria-hidden="true" />
                <span className="text-[#737B75] whitespace-nowrap shrink-0">
                  {ROLE_META[role].label}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#737B75] shrink-0" aria-hidden="true" />
                <span className="font-medium text-[#202923] truncate">{resolvedTitle}</span>
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {role === 'student' && (
                <Link
                  href="/student/submissions"
                  className="inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Submit Audio
                </Link>
              )}
              {role === 'teacher' && (
                <Link
                  href="/teacher/audio-review"
                  className="inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Review Queue
                </Link>
              )}
              {role === 'admin' && (
                <Link
                  href="/admin/batches"
                  className="inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Configure Batches
                </Link>
              )}
            </div>
          </header>

          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-6xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
