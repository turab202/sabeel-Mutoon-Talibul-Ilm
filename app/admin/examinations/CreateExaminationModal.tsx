'use client';

import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FieldWrapper, Input, Select } from '@/components/ui/Input';

interface Props {
  open: boolean;
  onClose(): void;
  batches: any[];
  mutoon: any[];
  onCreated(exam: any): void;
}

export function CreateExaminationModal({ open, onClose, batches, mutoon, onCreated }: Props) {
  const [batchId, setBatchId] = useState('');
  const [mutoonId, setMutoonId] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'oral' | 'written'>('oral');
  const [scheduledDate, setScheduledDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [timeZone, setTimeZone] = useState('PKT');
  const [zoomLink, setZoomLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setBatchId(''); setMutoonId(''); setTitle(''); setType('oral');
    setScheduledDate(''); setTimeSlot(''); setTimeZone('PKT');
    setZoomLink(''); setError(null);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required.'); return; }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/examinations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: batchId || null,
          mutoonId: mutoonId || null,
          title: title.trim(),
          type,
          scheduledDate: scheduledDate || null,
          timeSlot: timeSlot || null,
          timeZone,
          zoomLink: type === 'oral' ? (zoomLink || null) : null,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? 'Failed to create examination.');
      }
      const created = await res.json();
      onCreated(created);
      reset();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create examination.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Schedule Examination" description="Create a new examination for a batch.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 text-xs text-[#B42318] bg-[#FDF3F2] border border-[#F0C7C3] rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <FieldWrapper label="Batch" htmlFor="ce-batch">
          <Select id="ce-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">— Select batch —</option>
            {batches.map((b: any) => (
              <option key={b.id} value={b.id}>{b.code ?? b.id} — {b.level ?? b.name ?? ''}</option>
            ))}
          </Select>
        </FieldWrapper>

        <FieldWrapper label="Mutoon" htmlFor="ce-mutoon">
          <Select id="ce-mutoon" value={mutoonId} onChange={(e) => setMutoonId(e.target.value)}>
            <option value="">— Select mutoon —</option>
            {mutoon.map((m: any) => (
              <option key={m.id} value={m.id}>{m.title}</option>
            ))}
          </Select>
        </FieldWrapper>

        <FieldWrapper label="Title" htmlFor="ce-title" required>
          <Input id="ce-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Examination title" />
        </FieldWrapper>

        <FieldWrapper label="Type" htmlFor="ce-type" required>
          <Select id="ce-type" value={type} onChange={(e) => setType(e.target.value as 'oral' | 'written')}>
            <option value="oral">Oral</option>
            <option value="written">Written</option>
          </Select>
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FieldWrapper label="Date" htmlFor="ce-date">
            <Input id="ce-date" type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Time Slot" htmlFor="ce-slot">
            <Input id="ce-slot" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} placeholder="17:00 – 17:30" />
          </FieldWrapper>
        </div>

        <FieldWrapper label="Time Zone" htmlFor="ce-tz">
          <Input id="ce-tz" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} placeholder="PKT" />
        </FieldWrapper>

        {type === 'oral' && (
          <FieldWrapper label="Zoom Link" htmlFor="ce-zoom">
            <Input id="ce-zoom" type="url" value={zoomLink} onChange={(e) => setZoomLink(e.target.value)} placeholder="https://zoom.us/j/..." />
          </FieldWrapper>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#E7E9E3]">
          <Button type="button" variant="outline" size="sm" onClick={handleClose}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Schedule'}</Button>
        </div>
      </form>
    </Modal>
  );
}
