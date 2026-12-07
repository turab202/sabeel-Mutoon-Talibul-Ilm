import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase service-role storage helpers.
 * The client is created lazily at call time so that importing this
 * module never requires env vars to be present (build-safe).
 */

let cachedClient: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      'Supabase storage is not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }
  cachedClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  return cachedClient;
}

/**
 * Create a presigned upload URL for a file path.
 * Returns the URL to PUT the file to and the storage key it will occupy.
 */
export async function getPresignedUploadUrl(
  bucket: string,
  path: string,
  _expiresIn: number
): Promise<{ uploadUrl: string; storageKey: string }> {
  // Note: createSignedUploadUrl does not accept an expiry; the signed
  // upload URL is single-use and short-lived by design in Supabase.
  const { data, error } = await getClient()
    .storage.from(bucket)
    .createSignedUploadUrl(path);
  if (error || !data) {
    throw new Error(`Failed to create presigned upload URL: ${error?.message ?? 'unknown error'}`);
  }
  return { uploadUrl: data.signedUrl, storageKey: path };
}

/** Create a presigned download URL for an already-stored object. */
export async function getSignedUrl(
  bucket: string,
  storageKey: string,
  expiresIn: number
): Promise<string> {
  const { data, error } = await getClient()
    .storage.from(bucket)
    .createSignedUrl(storageKey, expiresIn);
  if (error || !data) {
    throw new Error(`Failed to create signed URL: ${error?.message ?? 'unknown error'}`);
  }
  return data.signedUrl;
}

/** Delete a stored object. */
export async function deleteFile(bucket: string, storageKey: string): Promise<void> {
  const { error } = await getClient().storage.from(bucket).remove([storageKey]);
  if (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
}
