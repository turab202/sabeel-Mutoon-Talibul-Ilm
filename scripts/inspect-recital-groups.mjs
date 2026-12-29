import pkg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });
const { Client } = pkg;

const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();

const cols = await c.query(`
  SELECT column_name, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_name = 'recital_groups'
  ORDER BY ordinal_position
`);
console.log('columns:');
for (const r of cols.rows) console.log(' ', r.column_name, '| nullable:', r.is_nullable, '| default:', r.column_default);

const fk = await c.query(`
  SELECT conname, pg_get_constraintdef(oid) as def
  FROM pg_constraint
  WHERE conrelid = 'recital_groups'::regclass
`);
console.log('\nconstraints:');
for (const r of fk.rows) console.log(' ', r.conname, ':', r.def);

const groups = await c.query('SELECT id, name, batch_id FROM recital_groups ORDER BY name');
console.log('\nexisting groups:');
for (const r of groups.rows) console.log(' ', r.name, '| batch_id:', r.batch_id);

// Check recital_sessions FK too
const sessCols = await c.query(`
  SELECT column_name, is_nullable
  FROM information_schema.columns
  WHERE table_name = 'recital_sessions' AND column_name IN ('batch_id','group_id')
  ORDER BY ordinal_position
`);
console.log('\nrecital_sessions batch_id/group_id:');
for (const r of sessCols.rows) console.log(' ', r.column_name, '| nullable:', r.is_nullable);

await c.end();
