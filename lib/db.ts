import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from '../db/schema';

export { schema };

/**
 * Returns a Drizzle client over Neon's HTTP driver.
 *
 * DATABASE_URL is validated lazily — only when a query is actually executed,
 * not when the module is imported. This allows Next.js to build the app
 * without DATABASE_URL being set in the build environment (e.g. GitHub Actions CI).
 *
 * Usage: const db = getDb(); inside each API route handler.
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
 * Lazy proxy — the actual Drizzle client is only created on first use,
 * not at module import time. This prevents build failures when DATABASE_URL
 * is absent in the build environment while still allowing `import { db }`
 * syntax across all route files.
 */
export const db = new Proxy({} as ReturnType<typeof getDb>, {
  get(_target, prop) {
    return getDb()[prop as keyof ReturnType<typeof getDb>];
  },
});
