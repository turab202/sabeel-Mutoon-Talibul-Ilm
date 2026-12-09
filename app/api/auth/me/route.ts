import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, ok, err } from '@/lib/api-helpers';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getAuthUser(request);
    // email is included in the JWT payload (set at login/refresh time) so no DB
    // round-trip is needed here. The value is always a string when the token is valid.
    return ok({
      id: user.sub,
      email: user.email,
      role: user.role,
      batchId: user.batchId ?? null,
      teacherBatchIds: user.teacherBatchIds ?? null,
    });
  } catch (error) {
    return err(error);
  }
}
