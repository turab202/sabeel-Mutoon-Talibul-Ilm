import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, ok, err } from '@/lib/api-helpers';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthUser(request);
    return ok({
      id: user.sub,
      // Email is not stored in the JWT payload — only in the DB.
      // Return null so the key is always present in the response shape.
      email: null as null,
      role: user.role,
      batchId: user.batchId,
      teacherBatchIds: user.teacherBatchIds,
    });
  } catch (error) {
    return err(error);
  }
}
