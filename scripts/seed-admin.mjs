/**
 * Seed script: creates the first admin user in Supabase and idempotently
 * seeds all ten permission grants so the bootstrap admin can operate without
 * manual DB intervention.
 *
 * Run once:  node scripts/seed-admin.mjs
 * Idempotent: safe to run multiple times.
 */
import pkg from 'pg';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });

const { Client } = pkg;

const ADMIN_EMAIL     = 'admin@sabeelunnajaah.org';
const ADMIN_FULL_NAME = 'SABEEL Admin';

const PERMISSIONS = [
  'manage_users',
  'manage_batches',
  'manage_curriculum',
  'manage_platform_settings',
  'view_all_results',
  'conduct_recitals',
  'conduct_oral_exams',
  'manage_examinations',
  'publish_results',
  'grant_permissions',
];

const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

async function seedPermissions(adminId) {
  console.log('\nSeeding admin permissions...');
  for (const permission of PERMISSIONS) {
    // Skip any permission that already has a non-revoked row (idempotent).
    const existing = await client.query(
      `SELECT id FROM admin_permissions WHERE user_id = $1 AND permission = $2 AND revoked_at IS NULL LIMIT 1`,
      [adminId, permission]
    );
    if (existing.rows.length > 0) {
      console.log(`  ↩  ${permission} already granted`);
      continue;
    }
    const grantId = crypto.randomUUID();
    const now = new Date();
    await client.query(
      `INSERT INTO admin_permissions (id, user_id, permission, batch_id, granted_by, granted_at, revoked_at)
       VALUES ($1, $2, $3, NULL, $4, $5, NULL)`,
      [grantId, adminId, permission, adminId, now]
    );
    console.log(`  ✅ Granted: ${permission}`);
  }
}

async function seedAdmin() {
  await client.connect();
  console.log('✅ Connected to Supabase');
  console.log('Checking for existing admin user...');

  const existing = await client.query(
    'SELECT id, email FROM users WHERE email = $1 LIMIT 1',
    [ADMIN_EMAIL]
  );

  if (existing.rows.length > 0) {
    const adminId = existing.rows[0].id;
    console.log(`\nAdmin user already exists: ${ADMIN_EMAIL}`);
    await seedPermissions(adminId);
    console.log('\nDone.');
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

  await seedPermissions(id);

  await client.end();
  process.exit(0);
}

seedAdmin().catch(async (e) => {
  console.error('Seed failed:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
});
