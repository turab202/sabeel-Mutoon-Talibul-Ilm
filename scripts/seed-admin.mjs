/**
 * Seed script: creates the first admin user in Supabase.
 * Uses the pg driver directly (same as migrate.mjs) — not the Neon HTTP driver.
 *
 * Run once:  node scripts/seed-admin.mjs
 * Idempotent: safe to run multiple times.
 */
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import { randomBytes, createHash } from 'crypto';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });

const { Client } = pkg;

const ADMIN_EMAIL    = 'admin@sabeelunnajaah.org';
const ADMIN_FULL_NAME = 'SABEEL Admin';

function genUUID() {
  // crypto.randomUUID() is available in Node 15+
  return crypto.randomUUID();
}

const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

async function seedAdmin() {
  await client.connect();
  console.log('✅ Connected to Supabase');
  console.log('Checking for existing admin user...');

  const existing = await client.query(
    'SELECT id, email FROM users WHERE email = $1 LIMIT 1',
    [ADMIN_EMAIL]
  );

  if (existing.rows.length > 0) {
    console.log(`\nAdmin user already exists: ${ADMIN_EMAIL}`);
    console.log('No changes made.');
    await client.end();
    process.exit(0);
  }

  const tempPassword = randomBytes(12).toString('base64url');
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const id = crypto.randomUUID();
  const now = new Date();

  await client.query(
    `INSERT INTO users (id, email, password_hash, role, full_name, is_active, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, ADMIN_EMAIL, passwordHash, 'admin', ADMIN_FULL_NAME, true, now, now]
  );

  console.log('\n✅ Admin user created!');
  console.log(`   Email:    ${ADMIN_EMAIL}`);
  console.log(`   Password: ${tempPassword}`);
  console.log('\n⚠️  Change this password immediately after first login.');

  await client.end();
  process.exit(0);
}

seedAdmin().catch(async (e) => {
  console.error('Seed failed:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
});
