import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from '../db/schema';

export { schema };

/**
 * Returns a Drizzle client over Neon's HTTP driver.
 *
 * Call this inside each API route handler rather than using the module-level
 * singleton — this ensures DATABASE_URL is read at request time, so a missing
 * env var produces a clear per-request 500 error rather than crashing the
 * Next.js server process at module-load time.
 *
 * Example:
 *   export async function GET(req: NextRequest) {
 *     const db = getDb();
 *     const rows = await db.select().from(schema.users);
 *   }
 */
export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. ' +
      'Add it to .env.local for local development or to your Vercel ' +
      'environment variables for production.'
    );
  }
  return drizzle(neon(databaseUrl), { schema });
}

/**
 * Module-level convenience export.
 * Safe in production (DATABASE_URL is always set on Vercel).
 * In local dev without .env.local, this will throw at the first import of
 * lib/db — use getDb() inside handlers if you need deferred initialisation.
 */
export const db = getDb();
