import type { ApiWeeklyPortionRow } from '@/types/api';

/**
 * Build the deterministic public URL for a learning-materials bucket object.
 * Returns undefined when storageKey is empty, null, or undefined — callers can
 * use this as a guard: only set a src/href when the value is defined.
 *
 * The learning-materials bucket is public in Supabase, so URLs are stable and
 * require no signing or additional API calls.
 */
export function materialPublicUrl(storageKey: string | null | undefined): string | undefined {
  if (!storageKey) return undefined;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return undefined;
  return `${supabaseUrl}/storage/v1/object/public/learning-materials/${storageKey}`;
}

/**
 * Map an ApiWeeklyPortionRow's storage keys to ready-to-use media URLs.
 *
 * - photoUrl:           public URL for the portion photo slide (from photoStorageKey).
 * - audioUrl:           public URL for the matn-recited audio (from audioStorageKey).
 * - explanationAudioUrl: prefers the verbatim external/YouTube link stored in
 *                        row.explanationAudioUrl; falls back to a public URL built
 *                        from explanationAudioStorageKey.
 * - pdfUrl:             public URL for the book-pages PDF (from bookPdfStorageKey).
 */
export function packMediaUrls(row: ApiWeeklyPortionRow): {
  photoUrl?: string;
  audioUrl?: string;
  explanationAudioUrl?: string;
  pdfUrl?: string;
} {
  return {
    photoUrl: materialPublicUrl(row.photoStorageKey),
    audioUrl: materialPublicUrl(row.audioStorageKey),
    explanationAudioUrl:
      row.explanationAudioUrl ?? materialPublicUrl(row.explanationAudioStorageKey),
    pdfUrl: materialPublicUrl(row.bookPdfStorageKey),
  };
}
