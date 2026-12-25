import { eq } from 'drizzle-orm';
import { db, schema } from '@/lib/db';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';
import { hasPermission } from '@/lib/permissions';
import { getPresignedUploadUrl, deleteFile } from '@/lib/storage';

/**
 * Derive a public URL for a Supabase storage object without any credentials.
 * Public buckets serve objects at a deterministic URL — no auth call required.
 */
function buildPublicUrl(storageKey: string): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set.');
  }
  return `${url}/storage/v1/object/public/batch-banners/${storageKey}`;
}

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

    const body = await request.json();
    const { fileName, contentType } = body ?? {};
    if (!fileName || !contentType) {
      throw new ApiError(400, 'fileName and contentType are required');
    }

    const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
      throw new ApiError(400, `contentType must be one of: ${ALLOWED_IMAGE_TYPES.join(', ')}`);
    }

    const storageKey = `banners/${id}/${Date.now()}-${fileName}`;
    const { uploadUrl } = await getPresignedUploadUrl('batch-banners', storageKey, 3600);
    const publicUrl = buildPublicUrl(storageKey);

    // Return the presigned upload URL and the eventual public URL without
    // writing to the DB. The client must PUT the file to `uploadUrl`, then
    // call PUT /api/admin/batches/{id} with { bannerImageUrl: publicUrl } to
    // persist. This ordering prevents a broken URL from landing in the DB if
    // the browser upload fails.
    return ok({ uploadUrl, storageKey, publicUrl });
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
      // Extract the storage key from the public URL: everything after /batch-banners/
      const parts = batch.bannerImageUrl.split('/batch-banners/');
      if (parts.length === 2) {
        await deleteFile('batch-banners', parts[1]);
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
