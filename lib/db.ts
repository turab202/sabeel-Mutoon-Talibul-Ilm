import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../db/schema';

export { schema };

/**
 * Returns a Drizzle client over postgres-js (standard PostgreSQL TCP driver).
 *
 * This works with Supabase, Neon, Railway, and any standard PostgreSQL.
 * The previous neon-http driver only worked with Neon's proprietary HTTP endpoint
 * and was incompatible with Supabase's standard PostgreSQL wire protocol.
 *
 * Uses the transaction pooler URL (port 6543) which is compatible with
 * Vercel serverless functions (no persistent connections).
 */
export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. ' +
        'Add it to .env.local for local development or to your Vercel environment variables for production.'
    );
  }
  const client = postgres(databaseUrl, {
    ssl: 'require',
    max: 1,              // serverless: one connection per function invocation
    idle_timeout: 20,    // close idle connections quickly
    connect_timeout: 10,
  });
  return drizzle(client, { schema });
}

/**
 * Lazy proxy — created on first use, not at module import time.
 * Prevents build failures when DATABASE_URL is absent.
 */
export const db = new Proxy({} as ReturnType<typeof getDb>, {
  get(_target, prop) {
    return getDb()[prop as keyof ReturnType<typeof getDb>];
  },
});
