import postgres from 'postgres';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const sql = postgres(process.env.DIRECT_DATABASE_URL, { ssl: 'require', max: 1 });
const tables = ['examinations','exam_papers','exam_questions','exam_options','exam_sessions','exam_answers','exam_eligibility','exam_audit_logs'];
for (const t of tables) {
  try {
    const r = await sql`SELECT COUNT(*) FROM ${sql(t)}`;
    console.log(t + ': EXISTS (rows: ' + r[0].count + ')');
  } catch (e) {
    console.log(t + ': MISSING - ' + e.message);
  }
}
await sql.end();
