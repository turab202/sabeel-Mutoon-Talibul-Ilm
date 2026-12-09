import { getPresignedUploadUrl } from '@/lib/storage';
import { getAuthUser, requireRole, ok, err, ApiError } from '@/lib/api-helpers';

const AUDIO_TYPES = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/x-m4a', 'audio/wav', 'audio/ogg'];
const MATERIAL_TYPES = [...AUDIO_TYPES, 'application/pdf', 'image/jpeg', 'image/png'];
const MAX_STUDENT_BYTES = 52428800;  // 50 MB
const MAX_MATERIAL_BYTES = 52428800;  // 50 MB — Supabase free tier limit

const EXT_MAP: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

function extFor(fileType: string): string {
  return EXT_MAP[fileType] ?? fileType.split('/')[1]?.replace('+', '') ?? 'bin';
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);
    const body = await request.json();
    const { bucket, fileType, fileSizeBytes, context } = body ?? {};

    if (!bucket || typeof bucket !== 'string') {
      throw new ApiError(400, 'bucket is required');
    }
    if (!fileType || typeof fileType !== 'string') {
      throw new ApiError(400, 'fileType is required');
    }
    if (typeof fileSizeBytes !== 'number' || fileSizeBytes <= 0) {
      throw new ApiError(400, 'fileSizeBytes must be a positive number');
    }

    let storageKey: string;

    if (bucket === 'student-submissions') {
      requireRole(user, 'student');
      if (!AUDIO_TYPES.includes(fileType)) throw new ApiError(400, 'File type not allowed');
      if (fileSizeBytes > MAX_STUDENT_BYTES) throw new ApiError(400, 'File too large');
      const ext = extFor(fileType);
      storageKey = `submissions/${user.batchId}/${user.sub}/${crypto.randomUUID()}.${ext}`;
    } else if (bucket === 'learning-materials') {
      requireRole(user, 'teacher', 'admin');
      if (!MATERIAL_TYPES.includes(fileType)) throw new ApiError(400, 'File type not allowed');
      if (fileSizeBytes > MAX_MATERIAL_BYTES) throw new ApiError(400, 'File too large');
      const ext = extFor(fileType);
      // Sanitise context: allow only alphanumeric, hyphens, and underscores.
      // This prevents path injection (e.g. context = '../../admin') from escaping the
      // materials/ prefix. Any other character is stripped; empty context defaults to 'general'.
      const safeContext = (context ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'general';
      storageKey = `materials/${safeContext}/${crypto.randomUUID()}.${ext}`;
    } else {
      throw new ApiError(400, 'Invalid bucket');
    }

    const result = await getPresignedUploadUrl(bucket, storageKey, 300);
    return ok({ uploadUrl: result.uploadUrl, storageKey: result.storageKey });
  } catch (error) {
    return err(error);
  }
}
