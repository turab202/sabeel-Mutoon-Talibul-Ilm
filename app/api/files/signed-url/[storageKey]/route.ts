import { getSignedUrl } from '@/lib/storage';
import { getAuthUser, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ storageKey: string }> },
) {
  try {
    const user = await getAuthUser(request);
    const { storageKey } = await params;

    // Decode once for the bucket/path split, then decode again to catch double-encoded
    // traversal sequences like %252e%252e → %2e%2e → .. .
    // Check for '..' after both decode passes to block all traversal variants.
    const decoded = decodeURIComponent(storageKey);
    const doubleDecoded = decodeURIComponent(decoded);
    if (decoded.includes('..') || doubleDecoded.includes('..')) {
      throw new ApiError(400, 'Invalid storage key');
    }
    const slashIdx = decoded.indexOf('/');
    if (slashIdx === -1) throw new ApiError(400, 'Invalid storage key');

    const bucket = decoded.slice(0, slashIdx);
    const filePath = decoded.slice(slashIdx + 1);

    if (bucket === 'student-submissions') {
      // filePath must be submissions/{batchId}/{userId}/filename
      const pathParts = filePath.split('/');
      if (pathParts[0] !== 'submissions' || pathParts.length < 4) {
        throw new ApiError(400, 'Invalid storage key');
      }
      const fileBatchId = pathParts[1]; // index 0 = 'submissions', index 1 = batchId
      if (user.role === 'student') {
        if (user.batchId !== fileBatchId) throw new ApiError(403, 'Access denied');
      } else if (user.role === 'teacher') {
        if (!(user.teacherBatchIds ?? []).includes(fileBatchId)) {
          throw new ApiError(403, 'Access denied');
        }
      } else if (user.role !== 'admin') {
        throw new ApiError(403, 'Access denied');
      }
    } else if (bucket === 'learning-materials') {
      // Learning materials are program-wide resources. Any authenticated user may fetch a signed
      // URL — batch isolation is not required for educational content (Shaykh audio, Matn text,
      // PDFs). All users are enrolled in the same program studying the same Mutoon texts.
    } else {
      throw new ApiError(403, 'Access denied');
    }

    const signedUrl = await getSignedUrl(bucket, filePath, 7200);
    return ok({ signedUrl });
  } catch (error) {
    return err(error);
  }
}
