import { NextResponse } from 'next/server';

// Temporary debug endpoint — REMOVE after fixing login
// Visit: /api/debug to see what env vars are present and test DB + JWT
export async function GET() {
  const checks: Record<string, string> = {};

  // Check env vars present (never log values)
  checks.DATABASE_URL = process.env.DATABASE_URL ? 'SET' : 'MISSING';
  checks.JWT_PRIVATE_KEY = process.env.JWT_PRIVATE_KEY ? `SET (length=${process.env.JWT_PRIVATE_KEY.length})` : 'MISSING';
  checks.JWT_PUBLIC_KEY = process.env.JWT_PUBLIC_KEY ? `SET (length=${process.env.JWT_PUBLIC_KEY.length})` : 'MISSING';
  checks.SESSION_SECRET = process.env.SESSION_SECRET ? 'SET' : 'MISSING';
  checks.NEXT_PUBLIC_USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK_DATA ?? 'MISSING';

  // Check JWT key format
  const priv = process.env.JWT_PRIVATE_KEY ?? '';
  checks.JWT_PRIVATE_KEY_HAS_BEGIN = priv.includes('BEGIN PRIVATE KEY') ? 'YES' : 'NO';
  checks.JWT_PRIVATE_KEY_HAS_NEWLINES = priv.includes('\n') ? 'YES (real newlines)' : 'NO (literal \\n only)';
  checks.JWT_PRIVATE_KEY_PREVIEW = priv.substring(0, 60).replace(/\n/g, '[NL]');

  // Try DB connection
  try {
    const { db, schema } = await import('@/lib/db');
    const rows = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
    checks.DB_CONNECTION = `OK (${rows.length} user rows found)`;
  } catch (e: unknown) {
    checks.DB_CONNECTION = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  // Try JWT key parse
  try {
    const { importPKCS8 } = await import('jose');
    const pem = priv.includes('\\n') ? priv.replace(/\\n/g, '\n') : priv;
    await importPKCS8(pem, 'RS256');
    checks.JWT_KEY_PARSE = 'OK';
  } catch (e: unknown) {
    checks.JWT_KEY_PARSE = `ERROR: ${e instanceof Error ? e.message : String(e)}`;
  }

  return NextResponse.json(checks);
}
