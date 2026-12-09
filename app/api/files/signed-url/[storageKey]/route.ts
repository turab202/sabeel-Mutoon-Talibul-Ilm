import { getSignedUrl } from '@/lib/storage';
import { getAuthUser, ok, err, ApiError } from '@/lib/api-helpers';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ storageKey: string }> },
) {
  try {
    const user = await getAuthUser(request);
    const { storageKey } = await params;

    const decoded = decodeURIComponent(storageKey);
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
      // any authenticated user allowed — already authenticated above
    } else {
      throw new ApiError(403, 'Access denied');
    }

    const signedUrl = await getSignedUrl(bucket, filePath, 7200);
    return ok({ signedUrl });
  } catch (error) {
    return err(error);
  }
}
