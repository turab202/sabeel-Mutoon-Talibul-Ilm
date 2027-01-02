'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, CalendarDays, Layers } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { useAdminTeachers } from '@/hooks/admin/useAdminTeachers';
import { useAdminMutoon } from '@/hooks/admin/useAdminMutoon';
import { useAdminRegistrations } from '@/hooks/admin/useAdminRegistrations';
import { useAdminNotifications } from '@/hooks/admin/useAdminNotifications';
import { useAdminRecitalSessions } from '@/hooks/admin/useAdminRecitalSessions';
import { useSabeel } from '@/features/authentication/SabeelProvider';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAdminOverviewPage() {
  const batchesQ = useAdminBatches();
  const teachersQ = useAdminTeachers();
  const mutoonQ = useAdminMutoon();
  const registrationsQ = useAdminRegistrations();
  const notificationsQ = useAdminNotifications();
  const recitalSessionsQ = useAdminRecitalSessions();

  if (
    batchesQ.isLoading ||
    teachersQ.isLoading ||
    mutoonQ.isLoading ||
    registrationsQ.isLoading ||
    notificationsQ.isLoading ||
    recitalSessionsQ.isLoading
  ) {
    return <QuerySkeleton text="Loading administrator overview…" variant="dashboard" role="admin" />;
  }

  if (batchesQ.error) return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  if (teachersQ.error) return <QueryError error={teachersQ.error} onRetry={() => void teachersQ.refetch()} />;
  if (mutoonQ.error) return <QueryError error={mutoonQ.error} onRetry={() => void mutoonQ.refetch()} />;
  if (registrationsQ.error) return <QueryError error={registrationsQ.error} onRetry={() => void registrationsQ.refetch()} />;
  if (notificationsQ.error) return <QueryError error={notificationsQ.error} onRetry={() => void notificationsQ.refetch()} />;

  const batches = batchesQ.data ?? [];
  const teachers = teachersQ.data ?? [];
  const mutoon = mutoonQ.data ?? [];
  const registrations = registrationsQ.data?.data ?? [];
  const notifications = notificationsQ.data ?? [];
  const recitalSessions = recitalSessionsQ.data ?? [];

  const openApplications = registrations.filter(
    (r) =>
      r.status === 'submitted' ||
      r.status === 'under_review' ||
      r.status === 'interview_scheduled',
  );
  const unreadNotifications = notifications.filter((n) => n.readAt === null);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingActivities = recitalSessions
    .filter((s) => s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)
    .map((s) => ({
      id: s.id,
      title: s.revisionMaterial,
      date: s.date,
      detail: s.timeLabel,
      href: '/admin/recitals',
      kind: 'Live recital',
    }));

  return (
    <div className="space-y-6">
      <div className="space-y-5 border-b border-[#E7E9E3] pb-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#737B75]">Sabeelun Najaah Administration</p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">
              Administrator Overview
            </h1>
            <p className="text-sm text-[#525D56]">
              Review pending applications, important alerts, batch status, and upcoming program activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/registrations"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] transition-colors"
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Review Applications</span>
            </Link>
            <Link
              href="/admin/batches"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
              <span>Manage Batches</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 pt-4 border-t border-[#E7E9E3] min-[480px]:grid-cols-3 min-[480px]:gap-4">
          <div>
            <p className="text-xs text-[#737B75]">Applications to review</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#B4690E]">{openApplications.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Unread notifications</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#173D35]">{unreadNotifications.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Configured batches</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#202923]">{batches.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#202923]">Batch Overview</h2>
            <Link href="/admin/batches" className="text-xs font-medium text-[#173D35] hover:underline">All batches</Link>
          </div>
          <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
            {batches.slice(0, 5).map((batch) => {
              const teacher = teachers.find((t) => t.id === batch.leadTeacherId);
              const currentMatn = mutoon.find((m) => m.id === batch.currentMutoonId);
              return (
                <div key={batch.id} className="flex flex-col gap-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#202923]">{batch.code} · {batch.name}</p>
                    <StatusBadge status={batch.status} />
                  </div>
                  <p className="text-xs text-[#525D56]">
                    {currentMatn?.title ?? 'No current Mutoon'} · {teacher?.fullName ?? 'No lead teacher'}
                  </p>
                  <p className="text-xs text-[#737B75]">{batch.timeZone}</p>
                </div>
              );
            })}
            {batches.length === 0 && <p className="py-3 text-sm text-[#737B75]">No batches configured yet.</p>}
          </div>
        </section>

        <div className="space-y-7">
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Applications Needing Attention</h2>
              <Link href="/admin/registrations" className="text-xs font-medium text-[#173D35] hover:underline">All applications</Link>
            </div>
            {openApplications.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {openApplications.slice(0, 4).map((reg) => (
                  <div key={reg.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#202923]">{reg.fullName}</p>
                      <p className="text-xs text-[#737B75]">{reg.referenceCode} · {reg.country}</p>
                    </div>
                    <StatusBadge status={reg.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No applications need attention.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Important Notifications</h2>
              <Link href="/admin/notifications" className="text-xs font-medium text-[#173D35] hover:underline">View all</Link>
            </div>
            {unreadNotifications.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {unreadNotifications.slice(0, 3).map((notification) => (
                  <Link key={notification.id} href={notification.href} className="block py-3 hover:bg-[#FAF8F2]">
                    <p className="text-sm font-medium text-[#202923]">{notification.title}</p>
                    <p className="mt-1 text-xs text-[#737B75]">{notification.message}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No unread notifications.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Upcoming Program Activity</h2>
              <CalendarDays className="h-4 w-4 text-[#737B75]" aria-hidden="true" />
            </div>
            {upcomingActivities.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {upcomingActivities.map((activity) => (
                  <Link key={activity.id} href={activity.href} className="flex items-start justify-between gap-3 py-3 hover:bg-[#FAF8F2]">
                    <div className="min-w-0">
                      <p className="text-xs text-[#737B75]">{activity.kind} · {activity.date}</p>
                      <p className="mt-1 truncate text-sm font-medium text-[#202923]">{activity.title}</p>
                      <p className="mt-1 text-xs text-[#737B75]">{activity.detail}</p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#173D35]">Open</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No upcoming recitals are scheduled.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ── Mock page ──────────────────────────────────────────────────────────────

function MockAdminOverviewPage() {
  const { batches, teachers, mutoon, applications, examinations, recitalSessions, notifications } = useSabeel();

  const openApplications = applications.filter(
    (a) => a.status === 'submitted' || a.status === 'under_review' || a.status === 'interview_scheduled'
  );
  const unreadNotifications = notifications.filter(
    (n) => n.recipientRole === 'admin' && !n.read
  );
  const upcomingActivities = [
    ...recitalSessions
      .filter((s) => s.participationStatus === 'scheduled')
      .slice(0, 3)
      .map((s) => ({ id: s.id, title: s.revisionMaterial, date: s.date, detail: `${s.timeLabel} · ${s.timeZone}`, href: '/admin/recitals', kind: 'Live recital' })),
    ...examinations
      .filter((e) => e.availabilityStatus !== 'completed')
      .slice(0, 3)
      .map((e) => ({ id: e.id, title: e.title, date: e.scheduledDate, detail: `${e.timeSlot} · ${e.timeZone}`, href: '/admin/examinations', kind: e.type === 'oral' ? 'Oral examination' : 'Written examination' })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="space-y-5 border-b border-[#E7E9E3] pb-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#737B75]">Sabeelun Najaah Administration</p>
            <h1 className="font-display text-2xl font-semibold text-[#173D35]">Administrator Overview</h1>
            <p className="text-sm text-[#525D56]">
              Review pending applications, important alerts, batch status, and upcoming program activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/registrations" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A] transition-colors">
              <Bell className="w-3.5 h-3.5" aria-hidden="true" /><span>Review Applications</span>
            </Link>
            <Link href="/admin/batches" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D8CE] bg-[#FFFFFF] text-xs font-medium text-[#202923] hover:bg-[#FAF8F2] transition-colors">
              <Layers className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" /><span>Manage Batches</span>
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 pt-4 border-t border-[#E7E9E3] min-[480px]:grid-cols-3 min-[480px]:gap-4">
          <div>
            <p className="text-xs text-[#737B75]">Applications to review</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#B4690E]">{openApplications.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Unread notifications</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#173D35]">{unreadNotifications.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#737B75]">Configured batches</p>
            <p className="text-xl font-semibold font-mono-tabular text-[#202923]">{batches.length}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#202923]">Batch Overview</h2>
            <Link href="/admin/batches" className="text-xs font-medium text-[#173D35] hover:underline">All batches</Link>
          </div>
          <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
            {batches.slice(0, 5).map((batch) => {
              const teacher = teachers.find((item) => item.id === batch.leadTeacherId);
              const currentMatn = mutoon.find((item) => item.id === batch.currentMutoonId);
              return (
                <div key={batch.id} className="flex flex-col gap-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#202923]">{batch.code} · {batch.name}</p>
                    <StatusBadge status={batch.status} />
                  </div>
                  <p className="text-xs text-[#525D56]">
                    {currentMatn?.title ?? 'No current Mutoon'} · {batch.studentCount} students · {teacher?.fullName ?? 'No lead teacher'}
                  </p>
                  <p className="text-xs text-[#737B75]">
                    {batch.timeZone} · Weekly Thathbeet {batch.weeklyThathbeetEnabled && batch.completedMutoonIds.length > 0 ? 'assigned' : 'not applicable'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-7">
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Applications Needing Attention</h2>
              <Link href="/admin/registrations" className="text-xs font-medium text-[#173D35] hover:underline">All applications</Link>
            </div>
            {openApplications.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {openApplications.slice(0, 4).map((application) => (
                  <div key={application.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#202923]">{application.fullName}</p>
                      <p className="text-xs text-[#737B75]">{application.referenceCode} · {application.country}</p>
                    </div>
                    <StatusBadge status={application.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No applications need attention.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Important Notifications</h2>
              <Link href="/admin/notifications" className="text-xs font-medium text-[#173D35] hover:underline">View all</Link>
            </div>
            {unreadNotifications.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {unreadNotifications.slice(0, 3).map((notification) => (
                  <Link key={notification.id} href={notification.href} className="block py-3 hover:bg-[#FAF8F2]">
                    <p className="text-sm font-medium text-[#202923]">{notification.title}</p>
                    <p className="mt-1 text-xs text-[#737B75]">{notification.message}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No unread notifications.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#202923]">Upcoming Program Activity</h2>
              <CalendarDays className="h-4 w-4 text-[#737B75]" aria-hidden="true" />
            </div>
            {upcomingActivities.length > 0 ? (
              <div className="divide-y divide-[#E7E9E3] border-y border-[#E7E9E3]">
                {upcomingActivities.map((activity) => (
                  <Link key={activity.id} href={activity.href} className="flex items-start justify-between gap-3 py-3 hover:bg-[#FAF8F2]">
                    <div className="min-w-0">
                      <p className="text-xs text-[#737B75]">{activity.kind} · {activity.date}</p>
                      <p className="mt-1 truncate text-sm font-medium text-[#202923]">{activity.title}</p>
                      <p className="mt-1 text-xs text-[#737B75]">{activity.detail}</p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#173D35]">Open</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="border-y border-[#E7E9E3] py-3 text-sm text-[#737B75]">No upcoming recitals or examinations are scheduled.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  if (!isMock) return <RealAdminOverviewPage />;
  return <MockAdminOverviewPage />;
}
