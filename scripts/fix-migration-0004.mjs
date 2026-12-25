/**
 * Applies the new parts of migration 0004 that weren't duplicates,
 * then marks the migration as applied in __drizzle_migrations.
 */
import pkg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const { Client } = pkg;
const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

async function run() {
  await client.connect();
  console.log('Connected to Supabase');

  // 1. Create permission index (new in 0004)
  try {
    await client.query(
      'CREATE INDEX IF NOT EXISTS "admin_permissions_permission_idx" ON "admin_permissions" USING btree ("permission")'
    );
    console.log('Index admin_permissions_permission_idx: OK');
  } catch (e) {
    console.log('Index (skipped):', e.message);
  }

  // 2. Add recital_attendance constraint (new in 0004 — restricts to participated/absent)
  try {
    await client.query(
      `ALTER TABLE "recital_attendance" ADD CONSTRAINT "recital_attendance_participation_status_check"
       CHECK (participation_status IN ('participated','absent'))`
    );
    console.log('recital_attendance constraint: OK');
  } catch (e) {
    console.log('Constraint (skipped — may already exist):', e.message);
  }

  // 3. Mark 0004 as applied so migrate.mjs does not attempt it again
  const existing = await client.query(
    "SELECT hash FROM __drizzle_migrations WHERE hash = $1",
    ['0004_ambiguous_black_bird']
  );
  if (existing.rows.length === 0) {
    await client.query(
      "INSERT INTO __drizzle_migrations (hash, created_at) VALUES ($1, $2)",
      ['0004_ambiguous_black_bird', Date.now()]
    );
    console.log('Migration 0004 marked as applied');
  } else {
    console.log('Migration 0004 already in tracking table');
  }

  await client.end();
  console.log('Done');
}

run().catch(async (e) => {
  console.error('Error:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
});
