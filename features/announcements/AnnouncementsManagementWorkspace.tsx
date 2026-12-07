'use client';

import React, { useMemo, useState } from 'react';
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
import { useSabeel } from '@/features/authentication/SabeelProvider';
import { Announcement, AnnouncementCategory } from '@/types/domain';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { FieldWrapper, Input, Select, Textarea } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';

const CATEGORY_OPTIONS: { value: AnnouncementCategory; label: string }[] = [
  { value: 'general_notice', label: 'General Notice' },
  { value: 'weekly_schedule', label: 'Weekly Schedule' },
  { value: 'results_published', label: 'Results Published' },
  { value: 'exam_announcement', label: 'Exam Announcement' },
  { value: 'live_recital_notice', label: 'Live Recital Notice' },
  { value: 'mutoon_update', label: 'Mutoon / Lesson Update' },
  { value: 'other', label: 'Other' },
];

export function AnnouncementsManagementWorkspace({
  scope,
}: {
  scope: 'teacher' | 'admin';
}) {
  const {
    activeTeacher,
    batches,
    announcements,
    publishAnnouncementMock,
    updateAnnouncementMock,
    toggleArchiveAnnouncementMock,
  } = useSabeel();

  const visibleBatches = useMemo(() => {
    if (scope === 'admin') return batches;
    return batches.filter((b) => activeTeacher.assignedBatchIds.includes(b.id));
  }, [batches, scope, activeTeacher.assignedBatchIds]);

  const [scopeFilter, setScopeFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('general_notice');
  const [audience, setAudience] = useState<'all' | 'batch' | 'teachers'>('batch');
  const [batchId, setBatchId] = useState<string>(visibleBatches[0]?.id ?? 'batch-03');
  const [priority, setPriority] = useState<'standard' | 'important'>('standard');
  const [publishedAt, setPublishedAt] = useState('2026-12-02');
  const [expiresAt, setExpiresAt] = useState('');
  const [attachmentTitle, setAttachmentTitle] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState<Announcement | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editCategory, setEditCategory] = useState<AnnouncementCategory>('general_notice');
  const [editAudience, setEditAudience] = useState<'all' | 'batch' | 'teachers'>('batch');
  const [editBatchId, setEditBatchId] = useState('batch-03');
  const [editPriority, setEditPriority] = useState<'standard' | 'important'>('standard');
  const [editExpiresAt, setEditExpiresAt] = useState('');
  const [editAttachmentTitle, setEditAttachmentTitle] = useState('');
  const [editAttachmentUrl, setEditAttachmentUrl] = useState('');

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (!showArchived && a.archived) return false;
      if (showArchived && !a.archived) return false;
      if (
        scope === 'teacher' &&
        a.audience === 'batch' &&
        a.batchId &&
        !activeTeacher.assignedBatchIds.includes(a.batchId)
      ) {
        return false;
      }
      if (scopeFilter === 'program' && a.audience !== 'all') return false;
      if (
        scopeFilter !== 'all' &&
        scopeFilter !== 'program' &&
        a.batchId !== scopeFilter
      ) {
        return false;
      }
      return true;
    });
  }, [announcements, showArchived, scope, activeTeacher.assignedBatchIds, scopeFilter]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setFormError('Please provide both an announcement title and message.');
      return;
    }

    publishAnnouncementMock({
      title: title.trim(),
      body: body.trim(),
      category,
      audience,
      batchId: audience === 'batch' ? batchId : undefined,
      priority,
      publishedAt,
      expiresAt: expiresAt || undefined,
      attachmentTitle: attachmentTitle.trim() || undefined,
      attachmentUrl: attachmentUrl.trim() || undefined,
      authorName:
        scope === 'admin' ? 'Sabeelun Najaah Academic Office' : activeTeacher.fullName,
    });

    setNotice(`Published announcement "${title.trim()}".`);
    setTitle('');
    setBody('');
    setAttachmentTitle('');
    setAttachmentUrl('');
    setExpiresAt('');
    setPriority('standard');
    setFormError(null);
  };

  const openEditModal = (item: Announcement) => {
    setEditing(item);
    setEditTitle(item.title);
    setEditBody(item.body);
    setEditCategory(item.category ?? 'general_notice');
    setEditAudience(item.audience);
    setEditBatchId(item.batchId ?? visibleBatches[0]?.id ?? 'batch-03');
    setEditPriority(item.priority);
    setEditExpiresAt(item.expiresAt ?? '');
    setEditAttachmentTitle(item.attachmentTitle ?? '');
    setEditAttachmentUrl(item.attachmentUrl ?? '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editTitle.trim() || !editBody.trim()) return;
    updateAnnouncementMock({
      id: editing.id,
      title: editTitle.trim(),
      body: editBody.trim(),
      category: editCategory,
      audience: editAudience,
      batchId: editAudience === 'batch' ? editBatchId : undefined,
      priority: editPriority,
      expiresAt: editExpiresAt || undefined,
      attachmentTitle: editAttachmentTitle.trim() || undefined,
      attachmentUrl: editAttachmentUrl.trim() || undefined,
    });
    setNotice(`Updated announcement "${editTitle.trim()}".`);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E7E9E3] rounded-xl p-6 space-y-1">
        <p className="text-xs text-[#737B75]">
          Cohort Communication · {visibleBatches.length} Available Batches
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#173D35]">
          Announcements &amp; Notices
        </h1>
        <p className="text-sm text-[#525D56]">
          Publish categorized notices, attach resource links or PDFs, pin important directives,
          set expiration dates, and edit or archive prior posts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <Card>
            <CardHeader
              title="Create Announcement"
              subtitle={
                scope === 'admin'
                  ? 'Author: Sabeelun Najaah Administration'
                  : `Author: ${activeTeacher.fullName}`
              }
            />

            <form onSubmit={handlePublish} className="mt-4 space-y-4">
              {formError && (
                <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              {notice && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#1E6B4B] bg-[#EFF7F3] border border-[#C2DFD2] rounded-lg p-3">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              )}

              <FieldWrapper label="Title" htmlFor="ann-title" required>
                <Input
                  id="ann-title"
                  value={title}
                  onChange={(e) => {
                    setNotice(null);
                    setTitle(e.target.value);
                  }}
                  placeholder="e.g., Week 15 Schedule & Recital Notice"
                />
              </FieldWrapper>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Category" htmlFor="ann-cat" required>
                  <Select
                    id="ann-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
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
                    onChange={(e) =>
                      setAudience(e.target.value as 'all' | 'batch' | 'teachers')
                    }
                  >
                    <option value="batch">Specific Batch</option>
                    <option value="all">All Batches</option>
                    {scope === 'admin' && <option value="teachers">Teachers Only</option>}
                  </Select>
                </FieldWrapper>

                {audience === 'batch' && (
                  <FieldWrapper label="Target Batch" htmlFor="ann-batch" required>
                    <Select
                      id="ann-batch"
                      value={batchId}
                      onChange={(e) => setBatchId(e.target.value)}
                    >
                      {visibleBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} — {b.level}
                        </option>
                      ))}
                    </Select>
                  </FieldWrapper>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Publication Date" htmlFor="ann-pub">
                  <Input
                    id="ann-pub"
                    type="date"
                    value={publishedAt}
                    onChange={(e) => setPublishedAt(e.target.value)}
                  />
                </FieldWrapper>
                <FieldWrapper label="Expiration Date (Optional)" htmlFor="ann-exp">
                  <Input
                    id="ann-exp"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </FieldWrapper>
              </div>

              <FieldWrapper label="Detailed Message" htmlFor="ann-body" required>
                <Textarea
                  id="ann-body"
                  rows={4}
                  value={body}
                  onChange={(e) => {
                    setNotice(null);
                    setBody(e.target.value);
                  }}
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

              <Button type="submit" className="w-full">
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Publish Announcement</span>
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  !showArchived
                    ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                    : 'bg-[#FFFFFF] text-[#525D56] border-[#E7E9E3]'
                }`}
              >
                Active Notices
              </button>
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  showArchived
                    ? 'bg-[#173D35] text-[#FFFFFF] border-[#173D35]'
                    : 'bg-[#FFFFFF] text-[#525D56] border-[#E7E9E3]'
                }`}
              >
                Archived
              </button>
            </div>

            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              aria-label="Filter announcements"
              className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-xs text-[#202923]"
            >
              <option value="all">All Visible Notices</option>
              <option value="program">Program-Wide Only</option>
              {visibleBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} Only
                </option>
              ))}
            </select>
          </div>

          {filteredAnnouncements.length === 0 ? (
            <EmptyState
              title={showArchived ? 'No archived announcements' : 'No active announcements'}
              description="Publish a notice on the left or switch filters."
            />
          ) : (
            <div className="space-y-3">
              {filteredAnnouncements.map((item) => {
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
                              : targetBatch?.code ?? 'Batch Notice'}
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
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(item)}
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleArchiveAnnouncementMock(item.id)}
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

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Announcement"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <FieldWrapper label="Title" htmlFor="edit-ann-title" required>
            <Input
              id="edit-ann-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Category" htmlFor="edit-ann-cat">
              <Select
                id="edit-ann-cat"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value as AnnouncementCategory)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </FieldWrapper>

            <FieldWrapper label="Priority" htmlFor="edit-ann-prio">
              <Select
                id="edit-ann-prio"
                value={editPriority}
                onChange={(e) =>
                  setEditPriority(e.target.value as 'standard' | 'important')
                }
              >
                <option value="standard">Standard</option>
                <option value="important">Important / Pinned</option>
              </Select>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Audience" htmlFor="edit-ann-aud">
              <Select
                id="edit-ann-aud"
                value={editAudience}
                onChange={(e) =>
                  setEditAudience(e.target.value as 'all' | 'batch' | 'teachers')
                }
              >
                <option value="batch">Specific Batch</option>
                <option value="all">All Batches</option>
                {scope === 'admin' && <option value="teachers">Teachers Only</option>}
              </Select>
            </FieldWrapper>

            {editAudience === 'batch' && (
              <FieldWrapper label="Batch" htmlFor="edit-ann-batch">
                <Select
                  id="edit-ann-batch"
                  value={editBatchId}
                  onChange={(e) => setEditBatchId(e.target.value)}
                >
                  {visibleBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
            )}
          </div>

          <FieldWrapper label="Message" htmlFor="edit-ann-body" required>
            <Textarea
              id="edit-ann-body"
              rows={3}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldWrapper label="Attachment Title" htmlFor="edit-att-title">
              <Input
                id="edit-att-title"
                value={editAttachmentTitle}
                onChange={(e) => setEditAttachmentTitle(e.target.value)}
              />
            </FieldWrapper>
            <FieldWrapper label="Attachment URL" htmlFor="edit-att-url">
              <Input
                id="edit-att-url"
                value={editAttachmentUrl}
                onChange={(e) => setEditAttachmentUrl(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Expiration Date" htmlFor="edit-ann-exp">
            <Input
              id="edit-ann-exp"
              type="date"
              value={editExpiresAt}
              onChange={(e) => setEditExpiresAt(e.target.value)}
            />
          </FieldWrapper>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
