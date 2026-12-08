import pkg from 'pg';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const { Client } = pkg;
const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const res = await client.query(`
  SELECT table_name 
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  ORDER BY table_name
`);

console.log(`\n✅ ${res.rows.length} tables in Supabase:\n`);
res.rows.forEach(r => console.log(`  • ${r.table_name}`));

await client.end();
