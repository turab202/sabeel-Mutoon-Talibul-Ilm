import { NextResponse } from 'next/server';

// Temporary debug endpoint — requires DEBUG_ENABLED=true env var
// Remove this file once login is confirmed working
export async function GET() {
  if (process.env.DEBUG_ENABLED !== 'true') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }
  const checks: Record<string, string> = {};

  // 1. Check env vars
  checks.DATABASE_URL = process.env.DATABASE_URL ? 'SET' : 'MISSING';
  checks.JWT_PRIVATE_KEY = process.env.JWT_PRIVATE_KEY
    ? `SET (length=${process.env.JWT_PRIVATE_KEY.length})`
    : 'MISSING';
  checks.JWT_PUBLIC_KEY = process.env.JWT_PUBLIC_KEY
    ? `SET (length=${process.env.JWT_PUBLIC_KEY.length})`
    : 'MISSING';
  checks.SESSION_SECRET = process.env.SESSION_SECRET ? 'SET' : 'MISSING';
  checks.NEXT_PUBLIC_USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK_DATA ?? 'MISSING';
  checks.NODE_ENV = process.env.NODE_ENV ?? 'MISSING';

  // 2. Check key format
  const priv = process.env.JWT_PRIVATE_KEY ?? '';
  checks.KEY_HAS_BEGIN = priv.includes('BEGIN PRIVATE KEY') ? 'YES' : 'NO';
  checks.KEY_HAS_REAL_NEWLINES = priv.includes('\n') ? 'YES' : 'NO';
  checks.KEY_HAS_LITERAL_SLASH_N = priv.includes('\\n') ? 'YES' : 'NO';
  checks.KEY_FIRST_60 = priv.substring(0, 60).replace(/\n/g, '[NL]').replace(/\\n/g, '[SLN]');
  checks.KEY_LAST_30 = priv.substring(priv.length - 30).replace(/\n/g, '[NL]').replace(/\\n/g, '[SLN]');

  // 3. Try DB
  try {
    const { db, schema } = await import('@/lib/db');
    const rows = await db.select({ id: schema.users.id, email: schema.users.email }).from(schema.users).limit(1);
    checks.DB = rows.length > 0 ? `OK — found user: ${rows[0].email}` : 'OK — no users yet';
  } catch (e: unknown) {
    checks.DB = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  // 4. Try JWT private key import
  try {
    const { importPKCS8 } = await import('jose');
    const normalized = priv.replace(/\\n/g, '\n');
    await importPKCS8(normalized, 'RS256');
    checks.JWT_IMPORT = 'OK (after \\n normalization)';
  } catch (e1: unknown) {
    try {
      const { importPKCS8 } = await import('jose');
      await importPKCS8(priv, 'RS256');
      checks.JWT_IMPORT = 'OK (raw, no normalization needed)';
    } catch (e2: unknown) {
      checks.JWT_IMPORT = `FAILED both ways. Error1: ${e1 instanceof Error ? e1.message : String(e1)} | Error2: ${e2 instanceof Error ? e2.message : String(e2)}`;
    }
  }

  // 5. Try bcrypt (sometimes fails in edge runtimes)
  try {
    const bcrypt = await import('bcryptjs');
    const hash = await bcrypt.hash('test', 10);
    const ok2 = await bcrypt.compare('test', hash);
    checks.BCRYPT = ok2 ? 'OK' : 'COMPARE FAILED';
  } catch (e: unknown) {
    checks.BCRYPT = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  return NextResponse.json(checks, { status: 200 });
}
