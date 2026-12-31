'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, Check } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useAdminNotifications } from '@/hooks/admin/useAdminNotifications';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiNotificationRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// ── Real-mode component ───────────────────────────────────────────────────────
function RealAdminNotificationsPage() {
  const queryClient = useQueryClient();
  const notificationsQ = useAdminNotifications();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const notifications: ApiNotificationRow[] = notificationsQ.data ?? [];

  const adminNotifs = useMemo(() => {
    return filter === 'unread'
      ? notifications.filter((n) => !n.readAt)
      : notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const handleMarkRead = async (id: string) => {
    try {
      await apiFetch(`/api/admin/notifications/${id}/read`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
    } catch {
      // best-effort
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await apiFetch('/api/admin/notifications/read-all', { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
    } catch {
      // best-effort
    } finally {
      setMarkingAll(false);
    }
  };

  if (notificationsQ.isLoading) return <QuerySkeleton text="جارٍ تحميل الإشعارات…" variant="list" />;
  if (notificationsQ.error)
    return (
      <QueryError
        error={notificationsQ.error}
        onRetry={() => void notificationsQ.refetch()}
      />
    );

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Administrative Alerts · {unreadCount} unread
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Notifications
          </h1>
          <p className="text-sm text-[#525D56]">
            Alerts for new student applications, batch milestones, and marksheet publication status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                filter === 'all'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                filter === 'unread'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark All Read</span>
            </Button>
          )}
        </div>
      </div>

      {adminNotifs.length === 0 ? (
        <EmptyState
          title="No pending alerts"
          description="There are no unread administrative notifications at this time."
          icon={<Bell className="w-5 h-5" aria-hidden="true" />}
        />
      ) : (
        <div className="space-y-3">
          {adminNotifs.map((n) => (
            <Card key={n.id} className={n.readAt ? 'opacity-85' : ''}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular">{new Date(n.createdAt).toLocaleString()}</span>
                    {!n.readAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#173D35]">Unread</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-sm font-semibold text-[#202923]">{n.title}</h2>
                  <p className="text-xs text-[#525D56]">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={n.href}
                    className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                  >
                    Open
                  </Link>
                  {!n.readAt && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleMarkRead(n.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Mock-mode component (unchanged) ──────────────────────────────────────────
function MockAdminNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useSabeel();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const adminNotifs = useMemo(() => {
    const mine = notifications.filter((n) => n.recipientRole === 'admin');
    return filter === 'unread' ? mine.filter((n) => !n.read) : mine;
  }, [notifications, filter]);

  const unreadCount = notifications.filter(
    (n) => n.recipientRole === 'admin' && !n.read
  ).length;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Administrative Alerts · {unreadCount} unread
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Notifications
          </h1>
          <p className="text-sm text-[#525D56]">
            Alerts for new student applications, batch milestones, and marksheet publication status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                filter === 'all'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                filter === 'unread'
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllNotificationsRead('admin')}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark All Read</span>
            </Button>
          )}
        </div>
      </div>

      {adminNotifs.length === 0 ? (
        <EmptyState
          title="No pending alerts"
          description="There are no unread administrative notifications at this time."
          icon={<Bell className="w-5 h-5" aria-hidden="true" />}
        />
      ) : (
        <div className="space-y-3">
          {adminNotifs.map((n) => (
            <Card key={n.id} className={n.read ? 'opacity-85' : ''}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular">{n.createdAt}</span>
                    {!n.read && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#173D35]">Unread</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-sm font-semibold text-[#202923]">{n.title}</h2>
                  <p className="text-xs text-[#525D56]">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={n.href}
                    className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-[#173D35] text-[#FFFFFF] text-xs font-medium hover:bg-[#12312A]"
                  >
                    Open
                  </Link>
                  {!n.read && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => markNotificationRead(n.id)}
                    >
                      Mark Read
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminNotificationsPage() {
  if (!isMock) return <RealAdminNotificationsPage />;
  return <MockAdminNotificationsPage />;
}
