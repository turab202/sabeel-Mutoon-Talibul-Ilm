import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const buckets = [
  {
    name: 'learning-materials',
    // Learning materials are intentionally public — they are non-sensitive educational content
    // (Shaykh audio, Matn text, PDFs) that benefits from CDN caching. No per-request signing
    // overhead is needed for content that is the same for every enrolled student.
    // Student submission audio (student-submissions bucket) is private and always requires a
    // signed URL.
    // fileSizeLimit: 50 MB — Supabase free tier maximum per file.
    options: { public: true, fileSizeLimit: 52428800 },
  },
  {
    name: 'student-submissions',
    options: {
      public: false,
      fileSizeLimit: 52428800,
      allowedMimeTypes: ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/x-m4a', 'audio/wav', 'audio/ogg'],
    },
  },
];

async function setup() {
  for (const { name, options } of buckets) {
    const { error } = await supabase.storage.createBucket(name, options);
    if (error) {
      if (error.message.includes('already exists')) {
        console.log(`⚠️  Bucket already exists: ${name}`);
      } else {
        console.error(`❌ Failed to create bucket ${name}:`, error.message);
        process.exit(1);
      }
    } else {
      console.log(`✅ Created bucket: ${name}`);
    }
  }
}

setup().catch((e) => {
  console.error('❌ Unexpected error:', e.message);
  process.exit(1);
});
