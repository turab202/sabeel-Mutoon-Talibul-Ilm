import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from '../db/schema';

/**
 * Drizzle client over Neon's HTTP driver. `DATABASE_URL` must be a Neon or
 * Supabase pooled (HTTP-compatible) connection string. The env var is read at
 * call time — this module is only ever imported inside request handlers.
 */
export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }
  return drizzle(neon(databaseUrl), { schema });
}

export const db = getDb();
export { schema };
