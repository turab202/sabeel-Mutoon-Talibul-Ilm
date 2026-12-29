import pkg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });
const { Client } = pkg;
const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
const r = await client.query('SELECT hash FROM "__drizzle_migrations" ORDER BY id');
console.log('Applied migrations:', r.rows.map(x => x.hash).join(', '));
const c = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'weekly_portion_packs' ORDER BY ordinal_position");
console.log('Columns:', c.rows.map(x => x.column_name).join(', '));
await client.end();
