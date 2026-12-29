import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tables = ['examinations','exam_papers','exam_questions','exam_options','exam_sessions','exam_answers','exam_eligibility','exam_audit_logs'];
for (const t of tables) {
  const r = await sb.from(t).select('id').limit(1);
  console.log(t + ':', r.error ? 'MISSING - ' + r.error.message : 'EXISTS');
}
