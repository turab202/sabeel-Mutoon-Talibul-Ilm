'use client';

import { useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { LoadingIndicator } from '@/components/ui/LoadingStates';
import { useCertificateImageUpload } from '@/hooks/admin/useCertificateImageUpload';

interface Props {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}

export function ImageUploadField({ label, value, onChange, hint }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, uploading, error } = useCertificateImageUpload(onChange);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void upload(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-[#202923]">{label}</label>
      <div className="flex items-center gap-2">
        {value ? (
          <div className="relative flex-shrink-0">
            <img
              src={value}
              alt={label}
              className="h-12 w-auto max-w-[120px] rounded border border-[#E7E9E3] object-contain bg-white p-1"
            />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#B42318] text-white hover:bg-[#911C13]"
              aria-label={`Remove ${label}`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : null}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E7E9E3] bg-[#F7F5ED] px-3 py-2 text-sm text-[#525D56] hover:bg-[#EFECE0] disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <LoadingIndicator className="h-4 w-4" label="Uploading image" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {uploading ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          </button>
          {hint && <p className="text-xs text-[#9CA3AF]">{hint}</p>}
          {error && <p className="text-xs text-[#B42318]">{error}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
