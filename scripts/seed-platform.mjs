/**
 * Seed platform-level data required for the app to function:
 * - platform_settings singleton row (id=1)
 * - programs row for Sabeelun Najaah
 *
 * Run once after migrations:  node scripts/seed-platform.mjs
 * Safe to run multiple times — idempotent.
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
  console.log('✅ Connected to Supabase');

  // 1. platform_settings singleton
  const existing = await client.query('SELECT id FROM platform_settings WHERE id = 1 LIMIT 1');
  if (existing.rows.length === 0) {
    await client.query(`
      INSERT INTO platform_settings (
        id, program_name, weekly_thathbeet_default_enabled,
        default_exam_pass_percentage, default_max_recital_sessions,
        allow_student_audio_upload, require_privacy_acknowledgment,
        storage_cleanup_threshold_percent, updated_at
      ) VALUES (
        1, 'Sabeelun Najaah', TRUE,
        70, 8,
        TRUE, TRUE,
        80, NOW()
      )
    `);
    console.log('✅ Created platform_settings row');
  } else {
    console.log('⏭️  platform_settings row already exists');
  }

  // 2. program row for Sabeelun Najaah
  const existingProg = await client.query(
    "SELECT id FROM programs LIMIT 1"
  );
  if (existingProg.rows.length === 0) {
    const { randomUUID } = await import('crypto');
    const id = randomUUID();
    await client.query(`
      INSERT INTO programs (id, name, arabic_name, description, created_at)
      VALUES ($1, $2, $3, $4, NOW())
    `, [
      id,
      'Sabeelun Najaah — Mutoon Talibul Ilm',
      'برنامج سبيل النجاح لحفظ متون طالب العلم',
      'A structured Islamic memorization and learning programme covering four classical Mutoon texts.',
    ]);
    console.log('✅ Created programs row (id:', id, ')');
  } else {
    console.log('⏭️  programs row already exists (id:', existingProg.rows[0].id, ')');
  }

  await client.end();
  console.log('\nDone.');
}

run().catch(async (e) => {
  console.error('Error:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
});
