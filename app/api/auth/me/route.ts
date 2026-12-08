import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, ok, err } from '@/lib/api-helpers';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthUser(request);
    return ok({
      id: user.sub,
      email: undefined, // email not in JWT payload — only in DB
      role: user.role,
      batchId: user.batchId,
      teacherBatchIds: user.teacherBatchIds,
    });
  } catch (error) {
    return err(error);
  }
}
