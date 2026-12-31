'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Megaphone, Paperclip, Pin } from 'lucide-react';
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { workspaceService } from '@/services/api/workspaceService';
import { AnnouncementCategory } from '@/types/domain';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError, QuerySkeleton } from '@/components/shared/AsyncState';
import { useStudentAnnouncements } from '@/hooks/student/useStudentAnnouncements';
import { useStudentBatch } from '@/hooks/student/useStudentBatch';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const CATEGORY_LABELS: Record<AnnouncementCategory, string> = {
  general_notice: 'General Notice',
  weekly_schedule: 'Weekly Schedule',
  results_published: 'Results Published',
  exam_announcement: 'Exam Announcement',
  live_recital_notice: 'Live Recital Notice',
  mutoon_update: 'Mutoon / Lesson Update',
  other: 'Other',
};

function categoryLabel(category: string | null): string | null {
  if (!category) return null;
  return CATEGORY_LABELS[category as AnnouncementCategory] ?? category;
}

function AnnouncementsBody({
  batchCode,
  announcements,
}: {
  batchCode: string;
  announcements: {
    id: string;
    title: string;
    body: string;
    category?: string | null;
    batchId?: string | null;
    priority: 'standard' | 'important';
    publishedAt: string;
    expiresAt?: string | null;
    attachmentTitle?: string | null;
    attachmentUrl?: string | null;
    authorName: string;
  }[];
}) {
  const [scope, setScope] = useState<'all' | 'batch' | 'important'>('all');

  const relevant = useMemo(() => {
    const sorted = [...announcements].sort((a, b) => {
      if (a.priority === 'important' && b.priority !== 'important') return -1;
      if (a.priority !== 'important' && b.priority === 'important') return 1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
    if (scope === 'batch') return sorted.filter((a) => a.batchId !== null);
    if (scope === 'important') return sorted.filter((a) => a.priority === 'important');
    return sorted;
  }, [announcements, scope]);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#737B75]">Notices · {batchCode}</p>
          <h1 className="font-display text-2xl font-semibold text-[#173D35]">Announcements</h1>
          <p className="text-sm text-[#525D56]">
            Official program notices and batch-specific updates from your teachers and
            administration.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3] self-start shrink-0">
          {(
            [
              { id: 'all', label: 'All Notices' },
              { id: 'batch', label: 'My Batch Only' },
              { id: 'important', label: 'Pinned / Important' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                scope === tab.id
                  ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                  : 'text-[#525D56] hover:text-[#202923]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {relevant.length === 0 ? (
        <EmptyState
          title="No announcements match this filter"
          description="Try switching to All Notices to see program-wide updates."
        />
      ) : (
        <div className="space-y-4">
          {relevant.map((item) => (
            <Card key={item.id}>
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737B75]">
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                    <span>{item.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.batchId ? `${batchCode} Notice` : 'All Batches'}
                    </span>
                    {item.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#173D35]">
                          {categoryLabel(item.category)}
                        </span>
                      </>
                    )}
                    {item.priority === 'important' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#B4690E]">
                          <Pin className="w-3 h-3" aria-hidden="true" />
                          Important
                        </span>
                      </>
                    )}
                  </span>
                  <span className="font-mono-tabular">
                    {item.publishedAt}
                    {item.expiresAt ? ` (Expires ${item.expiresAt})` : ''}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#202923]">{item.title}</h2>
                <p className="text-sm text-[#525D56] leading-relaxed">{item.body}</p>
                {item.attachmentUrl && (
                  <div className="pt-1">
                    <a
                      href={item.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#173D35] bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-3 py-1.5 hover:bg-[#EFECE0] transition-colors"
                    >
                      <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{item.attachmentTitle || 'View Resource Attachment'}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StudentAnnouncementsPage() {
  const { activeStudentBatch, announcements } = useSabeel();

  const batchQ = useStudentBatch({ enabled: !isMock });
  const announcementsQ = useStudentAnnouncements({ enabled: !isMock });

  const relevant = useMemo(() => {
    const base = workspaceService.getVisibleStudentAnnouncements(
      announcements,
      activeStudentBatch.id
    );
    return base;
  }, [announcements, activeStudentBatch.id]);

  if (!isMock) {
    const realError = batchQ.error ?? announcementsQ.error;
    if (realError) {
      return <QueryError error={realError} onRetry={() => void announcementsQ.refetch()} />;
    }
    if (batchQ.isLoading || announcementsQ.isLoading) {
      return <QuerySkeleton text="Loading program announcements…" variant="list" />;
    }
    const rows = announcementsQ.data ?? [];
    return (
      <AnnouncementsBody
        batchCode={batchQ.data?.code ?? ''}
        announcements={rows.map((row) => ({
          id: row.id,
          title: row.title,
          body: row.body,
          category: row.category,
          batchId: row.batchId,
          priority: row.priority,
          publishedAt: row.publishedAt,
          expiresAt: row.expiresAt,
          attachmentTitle: row.attachmentTitle,
          attachmentUrl: row.attachmentUrl,
          authorName: row.authorName,
        }))}
      />
    );
  }

  return (
    <AnnouncementsBody
      batchCode={activeStudentBatch.code}
      announcements={relevant}
    />
  );
}
