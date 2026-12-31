'use client';

import React, { useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherNotifications } from '@/hooks/teacher/useTeacherNotifications';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealNotificationsPage() {
  const queryClient = useQueryClient();
  const notificationsQuery = useTeacherNotifications(false, { enabled: true });
  const [markingId, setMarkingId] = useState<string | null>(null);

  if (notificationsQuery.isLoading) return <QuerySkeleton text="Loading notifications…" variant="list" />;
  if (notificationsQuery.error) {
    return (
      <QueryError
        error={notificationsQuery.error}
        onRetry={() => { void notificationsQuery.refetch(); }}
      />
    );
  }

  const notifications = notificationsQuery.data ?? [];
  const unread = notifications.filter((n) => !n.readAt);

  const handleMarkRead = async (id: string) => {
    setMarkingId(id);
    try {
      await apiFetch(`/api/teacher/notifications/${id}/read`, { method: 'PATCH' });
      await queryClient.invalidateQueries({ queryKey: ['teacher', 'notifications'] });
    } catch {
      // Best-effort
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Notifications · {unread.length} unread
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Notifications
        </h1>
        <p className="text-sm text-[#525D56]">
          System updates, announcements, and batch activity alerts.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D4D8CE] px-4 py-12 text-center">
          <Bell className="mx-auto h-8 w-8 text-[#D4D8CE]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#202923]">No notifications</p>
          <p className="mt-1 text-xs text-[#737B75]">You are all caught up.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E7E9E3] rounded-xl border border-[#E7E9E3] bg-[#FFFFFF]">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 px-4 py-4 ${!n.readAt ? 'bg-[#F7F5ED]' : ''}`}
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className={`text-sm font-medium ${!n.readAt ? 'text-[#173D35]' : 'text-[#202923]'}`}>
                  {n.title}
                </p>
                <p className="text-xs leading-relaxed text-[#525D56]">{n.message}</p>
                <p className="text-[11px] text-[#737B75]">
                  {new Date(n.createdAt).toLocaleDateString()}
                </p>
              </div>
              {!n.readAt && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={markingId === n.id}
                  onClick={() => { void handleMarkRead(n.id); }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{markingId === n.id ? 'Marking…' : 'Mark read'}</span>
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeacherNotificationsPage() {
  if (!isMock) return <RealNotificationsPage />;

  // Mock branch — no notifications in mock data, render empty state
  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Notifications</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Notifications</h1>
        <p className="text-sm text-[#525D56]">System updates, announcements, and batch activity alerts.</p>
      </div>
      <div className="rounded-xl border border-dashed border-[#D4D8CE] px-4 py-12 text-center">
        <Bell className="mx-auto h-8 w-8 text-[#D4D8CE]" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-[#202923]">No notifications</p>
        <p className="mt-1 text-xs text-[#737B75]">You are all caught up.</p>
      </div>
    </div>
  );
}
