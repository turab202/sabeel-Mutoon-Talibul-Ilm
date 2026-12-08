import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { eq } from 'drizzle-orm';
import { users } from '../db/schema/users.js';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

// Load .env.local
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env.local');
const envContent = readFileSync(envPath, 'utf-8');
for (const line of envContent.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx).trim();
  const value = trimmed.slice(eqIdx + 1).trim();
  if (!process.env[key]) process.env[key] = value;
}

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

const ADMIN_EMAIL = 'admin@sabeelunnajaah.org';
const ADMIN_FULL_NAME = 'SABEEL Admin';

async function seedAdmin() {
  console.log('Checking for existing admin user...');

  const existing = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(users.email, ADMIN_EMAIL))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Admin user already exists: ${ADMIN_EMAIL}`);
    console.log('Seed script is idempotent — no changes made.');
    process.exit(0);
  }

  const tempPassword = randomBytes(12).toString('base64url');
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  await db.insert(users).values({
    email: ADMIN_EMAIL,
    passwordHash,
    role: 'admin',
    fullName: ADMIN_FULL_NAME,
    isActive: true,
  });

  console.log('\n✅ Admin user created successfully!');
  console.log(`Email: ${ADMIN_EMAIL}`);
  console.log(`Temporary password: ${tempPassword}`);
  console.log('\n⚠️  IMPORTANT: Change this password immediately after first login.');
  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
