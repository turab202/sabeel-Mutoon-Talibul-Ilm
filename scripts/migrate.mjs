/**
 * Direct migration runner — applies all SQL migration files to Supabase.
 * Uses the session pooler (port 5432) which supports DDL and multi-statement SQL.
 */
import pkg from 'pg';
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });

const { Client } = pkg;
const __dir = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(__dir, '..', 'db', 'migrations');

const connectionString = process.env.DIRECT_DATABASE_URL;
if (!connectionString) {
  console.error('❌ DIRECT_DATABASE_URL is not set');
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

try {
  await client.connect();
  console.log('✅ Connected to Supabase PostgreSQL 17');

  // Create drizzle migrations tracking table if it doesn't exist
  await client.query(`
    CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
      id SERIAL PRIMARY KEY,
      hash TEXT NOT NULL,
      created_at BIGINT
    );
  `);
  console.log('✅ Migration tracking table ready');

  // Get already applied migrations
  const applied = await client.query('SELECT hash FROM "__drizzle_migrations"');
  const appliedHashes = new Set(applied.rows.map(r => r.hash));

  // Read migration files
  const files = readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('⚠️  No migration SQL files found in db/migrations/');
    process.exit(0);
  }

  let applied_count = 0;
  for (const file of files) {
    const hash = file.replace('.sql', '');
    if (appliedHashes.has(hash)) {
      console.log(`⏭️  Already applied: ${file}`);
      continue;
    }

    console.log(`⏳ Applying: ${file}`);
    const sql = readFileSync(join(migrationsDir, file), 'utf8');

    await client.query('BEGIN');
    try {
      await client.query(sql);
      await client.query(
        'INSERT INTO "__drizzle_migrations" (hash, created_at) VALUES ($1, $2)',
        [hash, Date.now()]
      );
      await client.query('COMMIT');
      console.log(`✅ Applied: ${file}`);
      applied_count++;
    } catch (e) {
      await client.query('ROLLBACK');
      console.error(`❌ Failed on ${file}:`, e.message);
      throw e;
    }
  }

  if (applied_count === 0) {
    console.log('✅ Database is already up to date');
  } else {
    console.log(`\n✅ Migration complete — ${applied_count} file(s) applied`);
  }
} catch (e) {
  console.error('❌ Migration failed:', e.message);
  process.exit(1);
} finally {
  await client.end();
}
