'use client';

import React from 'react';
import { AnnouncementsManagementWorkspace } from '@/features/announcements/AnnouncementsManagementWorkspace';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { useTeacherAnnouncements } from '@/hooks/teacher/useTeacherAnnouncements';
import type { ApiAnnouncementRow } from '@/types/api';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ExternalLink, Megaphone, Paperclip } from 'lucide-react';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

function RealAnnouncementsPage() {
  const announcementsQuery = useTeacherAnnouncements();

  if (announcementsQuery.isLoading) return <QuerySkeleton text="Loading announcements…" variant="list" />;
  if (announcementsQuery.error) {
    return (
      <QueryError
        error={announcementsQuery.error}
        onRetry={() => { void announcementsQuery.refetch(); }}
      />
    );
  }

  const rows: ApiAnnouncementRow[] = announcementsQuery.data ?? [];
  const active = rows.filter((a) => !a.archived);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Cohort Communication · {active.length} active notices</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">Announcements &amp; Notices</h1>
        <p className="text-sm text-[#525D56]">
          Program notices, batch-specific updates, and teacher circulars.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D4D8CE] px-4 py-12 text-center">
          <Megaphone className="mx-auto h-8 w-8 text-[#D4D8CE]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#202923]">No announcements</p>
          <p className="mt-1 text-xs text-[#737B75]">No active announcements at this time.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((item) => (
            <Card key={item.id}>
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                    <Megaphone className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    <span>
                      {item.audience === 'all' ? 'All Batches' : item.audience === 'teachers' ? 'Teachers Only' : 'Batch Notice'}
                    </span>
                    {item.category && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-[#173D35]">{item.category}</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono-tabular">{item.publishedAt}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.priority === 'important' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#ECD5B4] bg-[#FDF8F0] text-[#B4690E] text-xs font-medium">
                        Pinned
                      </span>
                    )}
                    {item.archived && <StatusBadge status="archived" />}
                  </div>
                </div>

                <h3 className="text-base font-semibold text-[#202923]">{item.title}</h3>
                <p className="text-sm text-[#525D56] leading-relaxed">{item.body}</p>

                {item.attachmentUrl && (
                  <a
                    href={item.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3 py-1.5 hover:bg-[#EFECE0]"
                  >
                    <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{item.attachmentTitle ?? 'Resource Attachment'}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}

                <p className="pt-2 border-t border-[#E7E9E3] text-xs text-[#737B75]">
                  By {item.authorName}
                  {item.expiresAt ? ` · Expires ${item.expiresAt}` : ''}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TeacherAnnouncementsPage() {
  if (!isMock) return <RealAnnouncementsPage />;
  return <AnnouncementsManagementWorkspace scope="teacher" />;
}
