'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ImageUploadField } from './ImageUploadField';

export interface Signatory {
  name: string;
  title: string;
  signatureUrl?: string;
}

interface Props {
  value: Signatory[];
  onChange: (value: Signatory[]) => void;
}

export function SignatoryEditor({ value, onChange }: Props) {
  const update = (index: number, patch: Partial<Signatory>) => {
    onChange(value.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const add = () => {
    onChange([...value, { name: '', title: '' }]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#202923]">Signatories</span>
        <Button type="button" size="sm" variant="secondary" onClick={add}>
          <Plus className="h-3.5 w-3.5" />
          Add signatory
        </Button>
      </div>

      {value.length === 0 && (
        <p className="text-xs text-[#9CA3AF]">No signatories added. Click "Add signatory" to add one.</p>
      )}

      {value.map((sig, i) => (
        <div key={i} className="rounded-lg border border-[#E7E9E3] bg-[#FAFAF7] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#737B75]">Signatory {i + 1}</span>
            <button
              type="button"
              onClick={() => remove(i)}
              className="text-[#B42318] hover:text-[#911C13] cursor-pointer"
              aria-label="Remove signatory"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-[#737B75]">Name</label>
              <Input
                value={sig.name}
                onChange={(e) => update(i, { name: e.target.value })}
                placeholder="e.g. Program Director"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#737B75]">Title</label>
              <Input
                value={sig.title}
                onChange={(e) => update(i, { title: e.target.value })}
                placeholder="e.g. Sabeelun Najaah"
              />
            </div>
          </div>
          <ImageUploadField
            label="Signature image (optional)"
            value={sig.signatureUrl ?? ''}
            onChange={(url) => update(i, { signatureUrl: url || undefined })}
            hint="PNG with transparent background recommended"
          />
        </div>
      ))}
    </div>
  );
}
