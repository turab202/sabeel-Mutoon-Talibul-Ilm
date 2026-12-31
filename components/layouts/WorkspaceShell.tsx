'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  Headphones,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  LogOut,
  Megaphone,
  MoreHorizontal,
  MessageSquareText,
  Mic,
  Repeat,
  Shield,
  Settings,
  TrendingUp,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  MOBILE_PRIMARY_NAVIGATION,
  ROLE_META,
  WORKSPACE_NAVIGATION,
} from '@/config/navigation';
import { UserRole } from '@/types/domain';
import { DevRoleSwitcher } from '@/components/shared/DevRoleSwitcher';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { authStore, useAuthUser, useSessionReady, type AuthUser } from '@/lib/auth-store';
import { apiFetch } from '@/lib/api-client';
import { useStudentNotifications } from '@/hooks/student/useStudentNotifications';
import { useTeacherNotifications } from '@/hooks/teacher/useTeacherNotifications';
import { useAdminNotifications } from '@/hooks/admin/useAdminNotifications';
import type { ApiNotificationRow } from '@/types/api';
import { FullPageLoading } from '@/components/ui/LoadingStates';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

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
  ClipboardList,
  FileText,
  GraduationCap,
  Headphones,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Megaphone,
  MessageSquareText,
  Mic,
  Repeat,
  Settings,
  Shield,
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
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [sessionReady, setSessionReady] = useState(() => {
    if (isMock) {
      // In mock mode the session is immediately ready — no refresh needed
      authStore.markSessionReady();
      return true;
    }
    return false;
  });
  const { setActiveRole, activeStudent, activeStudentBatch, activeTeacher, notifications } =
    useSabeel();
  const authUser = useAuthUser();

  useEffect(() => {
    if (!isMock) return;
    setActiveRole(role);
  }, [role, setActiveRole]);

  // Real mode: restore an in-memory session from the httpOnly refresh cookie.
  useEffect(() => {
    if (isMock || sessionReady) return;
    let active = true;
    const restoreSession = async () => {
      let restoreFailed = false;
      try {
        if (!authUser) {
          const refresh = await apiFetch<{ accessToken: string }>('/api/auth/refresh', {
            method: 'POST',
            retry: false,
            skipAuth: true,
          });
          authStore.setToken(refresh.accessToken);
          const me = await apiFetch<{
            id: string;
            email: string;
            role: AuthUser['role'];
          }>('/api/auth/me', { retry: false });
          authStore.setUser({
            id: me.id,
            email: me.email,
            role: me.role,
            fullName: authStore.getUser()?.fullName ?? me.email,
          });
        }
      } catch {
        authStore.clearAll();
        restoreFailed = true;
      } finally {
        if (active) {
          setSessionReady(true);
          authStore.markSessionReady();
          if (!authStore.getUser()) {
            router.replace(restoreFailed ? '/login?notice=session-restore' : '/login');
          }
        }
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, [authUser, sessionReady, router]);

  // Real mode: guard the workspace against a JWT role that does not match the route.
  useEffect(() => {
    if (isMock || !authUser || authUser.role === role) return;
    router.replace(`/${authUser.role}`);
  }, [authUser, role, router]);

  const studentNotifications = useStudentNotifications(true, {
    enabled: !isMock && role === 'student',
  });
  const teacherNotifications = useTeacherNotifications(true, {
    enabled: !isMock && role === 'teacher',
  });
  const adminNotifications = useAdminNotifications({
    enabled: !isMock && role === 'admin',
  });
  const realNotificationRows: ApiNotificationRow[] | undefined =
    role === 'student'
      ? studentNotifications.data
      : role === 'teacher'
      ? teacherNotifications.data
      : adminNotifications.data;
  const unreadCount = isMock
    ? notifications.filter((n) => n.recipientRole === role && !n.read).length
    : (realNotificationRows?.filter((row) => row.readAt == null).length ?? 0);

  const navItems = WORKSPACE_NAVIGATION[role];
  const currentNav = navItems.find((item) => item.href === pathname);
  const resolvedTitle = pageTitle ?? currentNav?.label ?? ROLE_META[role].label;
  const sections = useMemo(
    () => Array.from(new Set(navItems.map((item) => item.section ?? 'General'))),
    [navItems]
  );
  const currentSection = currentNav?.section ?? 'Overview';
  const mobilePrimaryItems = MOBILE_PRIMARY_NAVIGATION[role];
  const mobilePrimaryHrefs = new Set(mobilePrimaryItems.map((item) => item.href));
  const moreSections = sections
    .map((section) => ({
      section,
      items: navItems.filter(
        (item) => (item.section ?? 'General') === section && !mobilePrimaryHrefs.has(item.href)
      ),
    }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(`sabeel-nav-groups-${role}`);
        const parsed = saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
        if (active) {
          setExpandedSections(
            Object.fromEntries(
              sections.map((section) => [
                section,
                section === currentSection ||
                  (typeof parsed[section] === 'boolean'
                    ? parsed[section]
                    : section === 'Overview' || (role === 'teacher' && section === 'My Batches')),
              ])
            )
          );
        }
      } catch {
        if (active) {
          setExpandedSections(
            Object.fromEntries(
              sections.map((section) => [
                section,
                section === currentSection || section === 'Overview' || (role === 'teacher' && section === 'My Batches'),
              ])
            )
          );
        }
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [currentSection, role, sections]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moreOpen]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST', retry: false }).catch(() => null);
    authStore.clearAll();
    router.push('/login');
  };

  const identityName = isMock
    ? role === 'student'
      ? activeStudent.fullName
      : role === 'teacher'
      ? activeTeacher.fullName
      : ROLE_META.admin.defaultUser
    : authUser?.fullName ?? ROLE_META[role].label;

  const identitySub = isMock
    ? role === 'student'
      ? `${activeStudentBatch.code} · ${activeStudent.timeZone}`
      : role === 'teacher'
      ? `${activeTeacher.assignedBatchIds.length} assigned batches`
      : 'Program Administration'
    : role === 'student'
    ? 'Student workspace'
    : role === 'teacher'
    ? 'Teacher workspace'
    : 'Program Administration';

  const SidebarContent = (
    <div className="flex h-full flex-col border-r border-[#E7E9E3] bg-[#FFFFFF]">
      <div className="border-b border-[#E7E9E3] px-4 py-4">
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

      <nav aria-label={`${role} navigation`} className="flex-1 space-y-1.5 overflow-y-auto px-2.5 py-3">
        {sections.map((section) => {
          const items = navItems.filter((item) => (item.section ?? 'General') === section);
          const expanded = Boolean(expandedSections[section]);
          return (
            <section key={section}>
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => {
                  const next = { ...expandedSections, [section]: !expanded };
                  setExpandedSections(next);
                  try {
                    window.localStorage.setItem(`sabeel-nav-groups-${role}`, JSON.stringify(next));
                  } catch {
                    return;
                  }
                }}
                className="flex min-h-8 w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#525D56] transition-colors hover:bg-[#F7F5ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A66B]"
              >
                <span>{section}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${expanded ? '' : '-rotate-90'}`}
                  aria-hidden="true"
                />
              </button>
              {expanded && (
                <div className="mt-1 space-y-0.5">
                  {items.map((item) => {
                    const Icon = ICON_MAP[item.iconName] ?? LayoutDashboard;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-9 items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                          active
                            ? 'bg-[#173D35] text-[#FFFFFF] font-medium'
                            : 'text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#202923]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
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
              )}
            </section>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E7E9E3] space-y-1">
        <Link
          href="/"
          className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#173D35] transition-colors"
        >
          <span>Public Program Site</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
        {!isMock && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#525D56] hover:bg-[#F7F5ED] hover:text-[#173D35] transition-colors cursor-pointer"
          >
            <span>Sign Out</span>
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5ED]">
      {isMock && <DevRoleSwitcher />}

      {!isMock && !sessionReady ? (
        <FullPageLoading
          message="Restoring your session…"
          description="Checking your sign-in and preparing the right workspace."
        />
      ) : !isMock && (!authUser || authUser.role !== role) ? null : (
      <>
      <div className="flex-1 flex min-h-0">
        <aside className={`hidden shrink-0 lg:block ${role === 'teacher' ? 'w-[212px]' : 'w-[264px]'}`}>
          {SidebarContent}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="bg-[#FFFFFF] border-b border-[#E7E9E3] px-3 min-[400px]:px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="hidden text-[#737B75] whitespace-nowrap shrink-0 sm:inline">SABEEL</span>
                <ChevronRight className="hidden w-3.5 h-3.5 text-[#737B75] shrink-0 sm:block" aria-hidden="true" />
                <span className="hidden text-[#737B75] whitespace-nowrap shrink-0 sm:inline">
                  {ROLE_META[role].label}
                </span>
                <ChevronRight className="hidden w-3.5 h-3.5 text-[#737B75] shrink-0 sm:block" aria-hidden="true" />
                <span className="font-medium text-[#202923] truncate">{resolvedTitle}</span>
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {role === 'teacher' && (
                <Link
                  href="/teacher/recitals"
                  className="hidden sm:inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Live Recitals
                </Link>
              )}
              {role === 'admin' && (
                <Link
                  href="/admin/registrations"
                  className="hidden sm:inline-flex items-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] whitespace-nowrap shrink-0 transition-colors"
                >
                  Applications
                </Link>
              )}
            </div>
          </header>

          <main className="flex-1 px-3 min-[400px]:px-4 sm:px-6 lg:px-8 pt-6 pb-24 sm:pt-8 lg:pb-8 max-w-6xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      <nav
        aria-label="Primary workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E7E9E3] bg-[#FFFFFF] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {mobilePrimaryItems.map((item) => {
          const navItem = navItems.find((candidate) => candidate.href === item.href);
          const Icon = ICON_MAP[navItem?.iconName ?? ''] ?? LayoutDashboard;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium ${
                active ? 'text-[#173D35]' : 'text-[#737B75]'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C6A66B]`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls="workspace-more-menu"
          onClick={() => setMoreOpen((open) => !open)}
          className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium ${
            moreOpen || !mobilePrimaryHrefs.has(pathname)
              ? 'text-[#173D35]'
              : 'text-[#737B75]'
          } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C6A66B]`}
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="presentation">
          <button
            type="button"
            aria-label="Close More menu"
            onClick={() => setMoreOpen(false)}
            className="absolute inset-0 bg-[#202923]/40"
          />
          <div
            id="workspace-more-menu"
            role="dialog"
            aria-modal="true"
            aria-label="More workspace destinations"
            className="absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto rounded-t-xl border-t border-[#E7E9E3] bg-[#FFFFFF] px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+5rem)] shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#202923]">More</h2>
              <button
                type="button"
                aria-label="Close More menu"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-2 text-[#525D56] hover:bg-[#F7F5ED]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-4">
              {moreSections.map(({ section, items }) => (
                <section key={section}>
                  <h3 className="mb-1 px-2 text-xs font-semibold text-[#737B75]">{section}</h3>
                  <div className="grid grid-cols-1 gap-1">
                    {items.map((item) => {
                      const Icon = ICON_MAP[item.iconName] ?? LayoutDashboard;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMoreOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${
                            active
                              ? 'bg-[#173D35] font-medium text-[#FFFFFF]'
                              : 'text-[#525D56] hover:bg-[#F7F5ED]'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{item.label}</span>
                          {item.label === 'Notifications' && unreadCount > 0 && (
                            <span className="ml-auto rounded bg-[#EFECE0] px-1.5 py-0.5 text-[11px] font-mono-tabular text-[#173D35]">
                              {unreadCount}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
