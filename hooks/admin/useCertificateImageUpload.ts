'use client';

import { useState } from 'react';
import { apiFetch } from '@/lib/api-client';

interface UploadState {
  uploading: boolean;
  error: string | null;
}

interface PresignedResponse {
  uploadUrl: string;
  storageKey: string;
  publicUrl: string;
}

/**
 * Returns an upload function and state.
 * On success the public URL is returned and passed to onSuccess.
 */
export function useCertificateImageUpload(onSuccess: (publicUrl: string) => void) {
  const [state, setState] = useState<UploadState>({ uploading: false, error: null });

  const upload = async (file: File) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setState({ uploading: false, error: 'Only JPEG, PNG or WebP images are allowed.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setState({ uploading: false, error: 'Image must be under 5 MB.' });
      return;
    }
    setState({ uploading: true, error: null });
    try {
      const { uploadUrl, publicUrl } = await apiFetch<PresignedResponse>(
        '/api/files/presigned-upload',
        {
          method: 'POST',
          body: {
            bucket: 'learning-materials',
            fileType: file.type,
            fileSizeBytes: file.size,
            context: 'certificates',
          },
        },
      );
      const res = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });
      if (!res.ok) throw new Error('Upload failed');
      setState({ uploading: false, error: null });
      onSuccess(publicUrl);
    } catch (err) {
      setState({ uploading: false, error: err instanceof Error ? err.message : 'Upload failed' });
    }
  };

  return { upload, ...state };
}
