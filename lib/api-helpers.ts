import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { verifyAccessToken, type JwtPayload } from '@/lib/auth';
import { db, schema } from '@/lib/db';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function getAuthUser(request: Request): Promise<JwtPayload> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    throw new ApiError(401, 'Unauthorized');
  }
  const token = authHeader.slice(7);
  try {
    const user = await verifyAccessToken(token);
    const [activeUser] = await db.select({ isActive: schema.users.isActive })
      .from(schema.users)
      .where(eq(schema.users.id, user.sub))
      .limit(1);
    if (!activeUser?.isActive) throw new ApiError(401, 'Unauthorized');
    if (user.role === 'teacher') {
      const assignments = await db.select({ batchId: schema.teacherBatchAssignments.batchId })
        .from(schema.teacherBatchAssignments)
        .where(eq(schema.teacherBatchAssignments.teacherId, user.sub));
      return { ...user, teacherBatchIds: assignments.map((assignment) => assignment.batchId) };
    }
    return user;
  } catch {
    throw new ApiError(401, 'Unauthorized');
  }
}

export function requireRole(user: JwtPayload, ...roles: string[]): void {
  if (!roles.includes(user.role)) {
    throw new ApiError(403, 'Forbidden');
  }
}

export function ok(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function err(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error('Unexpected error:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
