import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const checks: Record<string, string> = {};

  checks.DATABASE_URL = process.env.DATABASE_URL ? 'SET' : 'MISSING';
  checks.JWT_PUBLIC_KEY = process.env.JWT_PUBLIC_KEY ? 'SET' : 'MISSING';

  // Test DB
  try {
    const { db, schema } = await import('@/lib/db');
    const rows = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
    checks.DB_USERS = `OK (${rows.length} rows)`;
  } catch (e: unknown) {
    checks.DB_USERS = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  // Test admin_permissions table
  try {
    const { db, schema } = await import('@/lib/db');
    const rows = await db.select({ id: schema.adminPermissions.id }).from(schema.adminPermissions).limit(1);
    checks.DB_ADMIN_PERMISSIONS = `OK (${rows.length} rows)`;
  } catch (e: unknown) {
    checks.DB_ADMIN_PERMISSIONS = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  // Test student_profiles join
  try {
    const { db, schema } = await import('@/lib/db');
    const { eq } = await import('drizzle-orm');
    const rows = await db
      .select({ id: schema.studentProfiles.id, name: schema.users.fullName })
      .from(schema.studentProfiles)
      .innerJoin(schema.users, eq(schema.studentProfiles.id, schema.users.id))
      .limit(1);
    checks.DB_STUDENT_JOIN = `OK (${rows.length} rows)`;
  } catch (e: unknown) {
    checks.DB_STUDENT_JOIN = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  // Test auth
  try {
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const { verifyAccessToken } = await import('@/lib/auth');
      const payload = await verifyAccessToken(authHeader.slice(7));
      checks.JWT = `OK — sub=${payload.sub} role=${payload.role}`;
      checks.JWT_PERMISSIONS = JSON.stringify(payload);
    } else {
      checks.JWT = 'No Bearer token provided';
    }
  } catch (e: unknown) {
    checks.JWT = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  return NextResponse.json(checks);
}
