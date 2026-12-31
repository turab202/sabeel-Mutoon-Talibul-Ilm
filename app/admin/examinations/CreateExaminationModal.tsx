'use client';

import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';
import { apiFetch } from '@/lib/api-client';
import type { ApiBatch, ApiMutoonRow } from '@/types/api';

interface Props {
  open: boolean;
  onClose(): void;
  batches: ApiBatch[];
  mutoon: ApiMutoonRow[];
  onCreated(exam: any): void;
}

export function CreateExaminationModal({ open, onClose, batches, mutoon, onCreated }: Props) {
  const [batchId, setBatchId] = useState('');
  const [mutoonId, setMutoonId] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'oral' | 'written'>('written');
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [timeZone, setTimeZone] = useState('PKT (UTC+5)');
  const [zoomLink, setZoomLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setBatchId(''); setMutoonId(''); setTitle(''); setType('written');
    setScheduledDate(''); setTimeSlot(''); setTimeZone('PKT (UTC+5)');
    setZoomLink(''); setError(null);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId) { setError('Please select a batch.'); return; }
    if (!mutoonId) { setError('Please select a Mutoon.'); return; }
    if (!title.trim()) { setError('Title is required.'); return; }
    if (!scheduledDate) { setError('Scheduled date is required.'); return; }
    if (!timeSlot.trim()) { setError('Time slot is required (e.g. 17:00 – 18:00).'); return; }
    setSaving(true);
    setError(null);
    try {
      const created = await apiFetch<any>('/api/admin/examinations', {
        method: 'POST',
        body: {
          batchId,
          mutoonId,
          title: title.trim(),
          type,
          scheduledDate,
          timeSlot: timeSlot.trim(),
          timeZone: timeZone.trim(),
          zoomLink: type === 'oral' ? (zoomLink.trim() || null) : null,
        },
      });
      onCreated(created);
      reset();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create examination.');
    } finally {
      setSaving(false);
    }
  };

  // Filter out archived batches
  const activeBatches = batches.filter((b) => b.status !== 'archived');

  return (
    <Modal open={open} onClose={handleClose} title="Schedule Examination" description="Create a new examination for a batch." size="lg">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldWrapper label="Batch" htmlFor="ce-batch" required>
            <Select id="ce-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              <option value="">— Select batch —</option>
              {activeBatches.map((b) => (
                <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Mutoon" htmlFor="ce-mutoon" required>
            <Select id="ce-mutoon" value={mutoonId} onChange={(e) => setMutoonId(e.target.value)}>
              <option value="">— Select Mutoon —</option>
              {mutoon.map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Examination Title" htmlFor="ce-title" required>
            <Input id="ce-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Nawaaqidh Al-Islam — Written Exam" />
          </FieldWrapper>

          <FieldWrapper label="Type" htmlFor="ce-type" required>
            <Select id="ce-type" value={type} onChange={(e) => setType(e.target.value as 'oral' | 'written')}>
              <option value="written">Written (Examination Build, timed)</option>
              <option value="oral">Oral (Zoom)</option>
            </Select>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="Scheduled Date" htmlFor="ce-date" required>
            <Input id="ce-date" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Time Slot" htmlFor="ce-slot" required hint="e.g. 17:00 – 18:00">
            <Input id="ce-slot" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} placeholder="17:00 – 18:00" />
          </FieldWrapper>
        </div>

        <FieldWrapper label="Time Zone" htmlFor="ce-tz">
          <Input id="ce-tz" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} placeholder="PKT (UTC+5)" />
        </FieldWrapper>

        {type === 'oral' && (
          <FieldWrapper label="Zoom Link" htmlFor="ce-zoom">
            <Input id="ce-zoom" type="url" value={zoomLink} onChange={(e) => setZoomLink(e.target.value)} placeholder="https://zoom.us/j/..." />
          </FieldWrapper>
        )}

        {type === 'written' && (
          <div className="bg-[#FAF8F2] border border-[#E7E9E3] rounded-lg px-4 py-3 text-xs text-[#525D56]">
            After scheduling, go to <strong className="text-[#173D35]">Build Questions</strong> to create the question paper, then publish it before opening the exam to students.
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>Cancel</Button>
          <Button type="submit" size="sm" loading={saving} disabled={saving}>{saving ? 'Scheduling…' : 'Schedule Examination'}</Button>
        </div>
      </form>
    </Modal>
  );
}
