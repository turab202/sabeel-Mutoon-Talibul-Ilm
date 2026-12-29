/**
 * Migration: make recital_groups.batch_id nullable (platform-wide groups).
 * Also nulls out batch_id on the 3 existing seeded groups.
 * Safe to re-run (idempotent).
 */
import pkg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });
const { Client } = pkg;

const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

// 1. Drop the NOT NULL constraint on batch_id
await c.query(`
  ALTER TABLE recital_groups
  ALTER COLUMN batch_id DROP NOT NULL
`);
console.log('✓ recital_groups.batch_id is now nullable');

// 2. Null out batch_id on the 3 platform-wide groups
const r = await c.query(`
  UPDATE recital_groups
  SET batch_id = NULL
  WHERE name IN ('Group 1', 'Group 2', 'Group 3')
  RETURNING id, name
`);
console.log('✓ cleared batch_id for:', r.rows.map(x => x.name).join(', '));

await c.end();
console.log('done');
