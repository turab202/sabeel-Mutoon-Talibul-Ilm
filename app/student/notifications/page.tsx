'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, Check } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { apiFetch } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentNotifications } from '@/hooks/student/useStudentNotifications';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

interface NotificationView {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  href: string;
  unread: boolean;
}

function NotificationsBody({
  rows,
  onMarkRead,
  onMarkAllRead,
}: {
  rows: NotificationView[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const unreadCount = rows.filter((n) => n.unread).length;
  const visible = filter === 'unread' ? rows.filter((n) => n.unread) : rows;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">
            Activity Alerts · {unreadCount} unread
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">
            Notifications
          </h1>
          <p className="text-sm text-[#525D56]">
            Alerts for teacher audio feedback, recital Zoom links, and upcoming examinations.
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
            <Button variant="outline" size="sm" onClick={onMarkAllRead}>
              <Check className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </Button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="You are caught up"
          description="There are no unread notifications in your queue."
          icon={<Bell className="w-5 h-5" aria-hidden="true" />}
        />
      ) : (
        <div className="space-y-3">
          {visible.map((n) => (
            <Card key={n.id} className={n.unread ? '' : 'opacity-85'}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#737B75]">
                    <span className="font-mono-tabular">{n.createdAt}</span>
                    {n.unread && (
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
                  {n.unread && (
                    <Button variant="outline" size="sm" onClick={() => onMarkRead(n.id)}>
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

export default function StudentNotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useSabeel();
  const queryClient = useQueryClient();

  const notificationsQ = useStudentNotifications(false, { enabled: !isMock });

  const studentNotifs = useMemo(() => {
    const mine = notifications.filter((n) => n.recipientRole === 'student');
    return mine.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      createdAt: n.createdAt,
      href: n.href,
      unread: !n.read,
    }));
  }, [notifications]);

  if (!isMock) {
    if (notificationsQ.error) {
      return <QueryError error={notificationsQ.error} onRetry={() => void notificationsQ.refetch()} />;
    }
    if (notificationsQ.isLoading) {
      return <QuerySkeleton text="Loading your notifications…" variant="list" />;
    }

    const invalidate = async () => {
      await queryClient.invalidateQueries({ queryKey: ['student', 'notifications'] });
    };

    const rows = (notificationsQ.data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      message: row.message,
      createdAt: row.createdAt,
      href: row.href,
      unread: row.readAt == null,
    }));

    return (
      <NotificationsBody
        rows={rows}
        onMarkRead={(id) => {
          void apiFetch(`/api/student/notifications/${id}/read`, { method: 'PATCH' })
            .then(invalidate)
            .catch(() => null);
        }}
        onMarkAllRead={() => {
          void apiFetch('/api/student/notifications/mark-all-read', { method: 'POST' })
            .then(invalidate)
            .catch(() => null);
        }}
      />
    );
  }

  return (
    <NotificationsBody
      rows={studentNotifs}
      onMarkRead={markNotificationRead}
      onMarkAllRead={() => markAllNotificationsRead('student')}
    />
  );
}
