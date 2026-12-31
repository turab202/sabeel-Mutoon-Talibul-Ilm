import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { deleteFile } from '@/lib/storage';
import { createClient } from '@supabase/supabase-js';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const BUCKET = 'batch-banners';

function getStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new ApiError(500, 'Storage is not configured.');
  return createClient(url, key, { auth: { persistSession: false } });
}

function buildPublicUrl(storageKey: string): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new ApiError(500, 'Storage is not configured.');
  return `${url}/storage/v1/object/public/${BUCKET}/${storageKey}`;
}

/**
 * POST /api/admin/batches/:id/banner
 *
 * Accepts multipart/form-data with a single "file" field.
 * Uploads the image server-side to Supabase (no browser→Supabase CORS issue),
 * persists the public URL in the batch record, and returns it.
 *
 * Also handles the legacy JSON body { fileName, contentType } for backwards
 * compatibility — in that case it still returns a presigned URL, but the
 * preferred path is multipart upload.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) {
      throw new ApiError(403, 'Forbidden');
    }
    const { id } = await params;

    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
      // ── Server-side proxy upload (preferred, no CORS) ──────────────────
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || typeof file === 'string') {
        throw new ApiError(400, 'A file field is required.');
      }

      if (!ALLOWED_TYPES.includes(file.type)) {
        throw new ApiError(400, `File type must be one of: ${ALLOWED_TYPES.join(', ')}`);
      }
      if (file.size > MAX_SIZE) {
        throw new ApiError(400, 'File must be 5 MB or smaller.');
      }

      // Delete existing banner from storage before replacing
      const [current] = await db
        .select({ bannerImageUrl: schema.batches.bannerImageUrl })
        .from(schema.batches)
        .where(eq(schema.batches.id, id))
        .limit(1);
      if (current?.bannerImageUrl) {
        const parts = current.bannerImageUrl.split(`/${BUCKET}/`);
        if (parts.length === 2) {
          await deleteFile(BUCKET, parts[1]).catch(() => { /* non-fatal */ });
        }
      }

      const ext = file.name.split('.').pop() ?? 'jpg';
      const storageKey = `banners/${id}/${Date.now()}.${ext}`;
      const arrayBuffer = await file.arrayBuffer();

      const { error: uploadError } = await getStorageClient()
        .storage.from(BUCKET)
        .upload(storageKey, arrayBuffer, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) {
        throw new ApiError(500, `Storage upload failed: ${uploadError.message}`);
      }

      const publicUrl = buildPublicUrl(storageKey);

      await db
        .update(schema.batches)
        .set({ bannerImageUrl: publicUrl, updatedAt: new Date() })
        .where(eq(schema.batches.id, id));

      return ok({ publicUrl });
    }

    // ── Legacy: JSON body returns presigned URL (kept for compatibility) ──
    const body = await request.json();
    const { fileName, contentType: fileContentType } = body ?? {};
    if (!fileName || !fileContentType) {
      throw new ApiError(400, 'fileName and contentType are required');
    }
    if (!ALLOWED_TYPES.includes(fileContentType)) {
      throw new ApiError(400, `contentType must be one of: ${ALLOWED_TYPES.join(', ')}`);
    }

    const storageKey = `banners/${id}/${Date.now()}-${fileName}`;
    const { data, error } = await getStorageClient()
      .storage.from(BUCKET)
      .createSignedUploadUrl(storageKey);
    if (error || !data) {
      throw new ApiError(500, `Failed to create upload URL: ${error?.message ?? 'unknown'}`);
    }
    const publicUrl = buildPublicUrl(storageKey);
    return ok({ uploadUrl: data.signedUrl, storageKey, publicUrl });
  } catch (error) {
    return err(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getAuthUser(request);
    requireRole(user, 'admin');
    if (!(await hasPermission(user.sub, 'manage_batches'))) {
      throw new ApiError(403, 'Forbidden');
    }
    const { id } = await params;

    const [batch] = await db
      .select({ bannerImageUrl: schema.batches.bannerImageUrl })
      .from(schema.batches)
      .where(eq(schema.batches.id, id))
      .limit(1);

    if (!batch) throw new ApiError(404, 'Batch not found');

    if (batch.bannerImageUrl) {
      const parts = batch.bannerImageUrl.split(`/${BUCKET}/`);
      if (parts.length === 2) {
        await deleteFile(BUCKET, parts[1]).catch(() => { /* non-fatal */ });
      }
    }

    await db
      .update(schema.batches)
      .set({ bannerImageUrl: null, updatedAt: new Date() })
      .where(eq(schema.batches.id, id));

    return ok({ success: true });
  } catch (error) {
    return err(error);
  }
}
