'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Megaphone,
  Paperclip,
  Pin,
  Send,
} from 'lucide-react';
import { QuerySkeleton, QueryError } from '@/components/shared/AsyncState';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { AnnouncementsManagementWorkspace } from '@/features/announcements/AnnouncementsManagementWorkspace';
import { useAdminAnnouncements } from '@/hooks/admin/useAdminAnnouncements';
import { useAdminBatches } from '@/hooks/admin/useAdminBatches';
import { apiFetch } from '@/lib/api-client';
import { useQueryClient } from '@tanstack/react-query';
import type { ApiAnnouncementRow } from '@/types/api';

const isMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

const CATEGORY_OPTIONS = [
  { value: 'general_notice', label: 'General Notice' },
  { value: 'weekly_schedule', label: 'Weekly Schedule' },
  { value: 'results_published', label: 'Results Published' },
  { value: 'exam_announcement', label: 'Exam Announcement' },
  { value: 'live_recital_notice', label: 'Live Recital Notice' },
  { value: 'mutoon_update', label: 'Mutoon / Lesson Update' },
  { value: 'other', label: 'Other' },
];

function RealAdminAnnouncementsPage() {
  const announcementsQ = useAdminAnnouncements({ archived: false });
  const batchesQ = useAdminBatches();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ApiAnnouncementRow | null>(null);

  // Create form state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('general_notice');
  const [audience, setAudience] = useState<'all' | 'batch' | 'teachers'>('batch');
  const [batchId, setBatchId] = useState('');
  const [priority, setPriority] = useState<'standard' | 'important'>('standard');
  const [expiresAt, setExpiresAt] = useState('');
  const [attachmentTitle, setAttachmentTitle] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');

  // Edit form state
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editExpiresAt, setEditExpiresAt] = useState('');

  if (announcementsQ.isLoading || batchesQ.isLoading) {
    return <QuerySkeleton text="Loading announcements…" />;
  }
  if (announcementsQ.error) {
    return (
      <QueryError error={announcementsQ.error} onRetry={() => void announcementsQ.refetch()} />
    );
  }
  if (batchesQ.error) {
    return <QueryError error={batchesQ.error} onRetry={() => void batchesQ.refetch()} />;
  }

  const announcements = announcementsQ.data ?? [];
  const batches = batchesQ.data ?? [];

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: ['admin', 'announcements'],
    });

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setFormError('Please provide both an announcement title and message.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await apiFetch('/api/admin/announcements', {
        method: 'POST',
        body: {
          title: title.trim(),
          body: body.trim(),
          category,
          audience,
          batchId: audience === 'batch' ? batchId || undefined : undefined,
          priority,
          publishedAt: new Date().toISOString().slice(0, 10),
          expiresAt: expiresAt || undefined,
          attachmentTitle: attachmentTitle.trim() || undefined,
          attachmentUrl: attachmentUrl.trim() || undefined,
        },
      });
      await invalidate();
      setNotice(`Published announcement "${title.trim()}".`);
      setTitle('');
      setBody('');
      setExpiresAt('');
      setAttachmentTitle('');
      setAttachmentUrl('');
      setPriority('standard');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to publish announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (item: ApiAnnouncementRow) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditBody(item.body);
    setEditExpiresAt(item.expiresAt ?? '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/announcements/${editing.id}`, {
        method: 'PATCH',
        body: {
          title: editTitle.trim(),
          body: editBody.trim(),
          expiresAt: editExpiresAt || undefined,
        },
      });
      await invalidate();
      setNotice(`Updated announcement "${editTitle.trim()}".`);
      setEditing(null);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveToggle = async (item: ApiAnnouncementRow) => {
    try {
      await apiFetch(`/api/admin/announcements/${item.id}`, { method: 'DELETE' });
      await invalidate();
      setNotice(item.archived ? `Restored "${item.title}".` : `Archived "${item.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to archive announcement.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">Cohort Communication · {batches.length} Available Batches</p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Announcements &amp; Notices
        </h1>
        <p className="text-sm text-[#525D56]">
          Publish categorized notices, attach resource links, pin important directives, and archive prior posts.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 text-sm font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader
              title="Create Announcement"
              subtitle="Author: Sabeelun Najaah Administration"
            />
            <form onSubmit={(e) => void handlePublish(e)} className="mt-4 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <FieldWrapper label="Title" htmlFor="ann-title" required>
                <Input
                  id="ann-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Week 15 Schedule & Recital Notice"
                />
              </FieldWrapper>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Category" htmlFor="ann-cat" required>
                  <Select
                    id="ann-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </FieldWrapper>
                <FieldWrapper label="Priority" htmlFor="ann-prio" required>
                  <Select
                    id="ann-prio"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as 'standard' | 'important')
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="important">Important / Pinned</option>
                  </Select>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Target Scope" htmlFor="ann-audience" required>
                  <Select
                    id="ann-audience"
                    value={audience}
                    onChange={(e) => setAudience(e.target.value as 'all' | 'batch' | 'teachers')}
                  >
                    <option value="batch">Specific Batch</option>
                    <option value="all">All Batches</option>
                    <option value="teachers">Teachers Only</option>
                  </Select>
                </FieldWrapper>
                {audience === 'batch' && (
                  <FieldWrapper label="Target Batch" htmlFor="ann-batch" required>
                    <Select
                      id="ann-batch"
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value)}
                    >
                      <option value="">Select batch…</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.level}
                        </option>
                      ))}
                    </Select>
                  </FieldWrapper>
                )}
              </div>

              <FieldWrapper label="Expiration Date (Optional)" htmlFor="ann-exp">
                <Input
                  id="ann-exp"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </FieldWrapper>

              <FieldWrapper label="Detailed Message" htmlFor="ann-body" required>
                <Textarea
                  id="ann-body"
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Provide instructions, schedule updates, or assessment links..."
                />
              </FieldWrapper>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Attachment Label (Optional)" htmlFor="ann-att-label">
                  <Input
                    id="ann-att-label"
                    value={attachmentTitle}
                    onChange={(e) => setAttachmentTitle(e.target.value)}
                    placeholder="e.g., Study Schedule PDF"
                  />
                </FieldWrapper>
                <FieldWrapper label="Resource / PDF URL (Optional)" htmlFor="ann-att-url">
                  <Input
                    id="ann-att-url"
                    type="url"
                    value={attachmentUrl}
                    onChange={(e) => setAttachmentUrl(e.target.value)}
                    placeholder="https://..."
                  />
                </FieldWrapper>
              </div>

              <Button type="submit" className="w-full" loading={submitting} disabled={submitting}>
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Publish Announcement</span>
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {announcements.length === 0 ? (
            <p className="text-sm text-[#737B75]">No active announcements.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((item) => {
                const targetBatch = item.batchId
                  ? batches.find((b) => b.id === item.batchId)
                  : null;
                const catLabel =
                  CATEGORY_OPTIONS.find((c) => c.value === item.category)?.label ??
                  'General Notice';

                return (
                  <Card key={item.id}>
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#737B75]">
                          <Megaphone className="w-3.5 h-3.5 text-[#173D35]" aria-hidden="true" />
                          <span>
                            {item.audience === 'all'
                              ? 'All Batches'
                              : item.audience === 'teachers'
                              ? 'Teachers Only'
                              : (targetBatch?.code ?? 'Batch Notice')}
                          </span>
                          <span>·</span>
                          <span className="font-medium text-[#173D35]">{catLabel}</span>
                          <span>·</span>
                          <span className="font-mono-tabular">{item.publishedAt}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.priority === 'important' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#ECD5B4] bg-[#FDF8F0] text-[#B4690E] text-xs font-medium">
                              <Pin className="w-3 h-3" aria-hidden="true" />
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
                          <span>{item.attachmentTitle || 'Resource Attachment'}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}

                      <div className="pt-2 border-t border-[#E7E9E3] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#737B75]">
                          By {item.authorName}
                          {item.expiresAt ? ` · Expires ${item.expiresAt}` : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => openEditModal(item)}>
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleArchiveToggle(item)}
                          >
                            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{item.archived ? 'Restore' : 'Archive'}</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Announcement">
        <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
          <FieldWrapper label="Title" htmlFor="edit-ann-title" required>
            <Input
              id="edit-ann-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </FieldWrapper>
          <FieldWrapper label="Message" htmlFor="edit-ann-body" required>
            <Textarea
              id="edit-ann-body"
              rows={3}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
            />
          </FieldWrapper>
          <FieldWrapper label="Expiration Date" htmlFor="edit-ann-exp">
            <Input
              id="edit-ann-exp"
              type="date"
              value={editExpiresAt}
              onChange={(e) => setEditExpiresAt(e.target.value)}
            />
          </FieldWrapper>
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={submitting} disabled={submitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AdminAnnouncementsPage() {
  if (!isMock) return <RealAdminAnnouncementsPage />;
  return <AnnouncementsManagementWorkspace scope="admin" />;
}
