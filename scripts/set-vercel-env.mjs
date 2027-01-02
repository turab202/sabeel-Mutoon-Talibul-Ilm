/**
 * Sets GMAIL_USER and GMAIL_APP_PASSWORD on Vercel via REST API.
 * Run once: node scripts/set-vercel-env.mjs
 */
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

// Get Vercel token and project info
const TOKEN = process.env.VERCEL_TOKEN;
const PROJECT = 'sabeel-mutoon-talibul-ilm';
const TEAM = 'turab202s-projects';

if (!TOKEN) {
  console.error('Set VERCEL_TOKEN in .env.local first');
  process.exit(1);
}

const vars = [
  { key: 'GMAIL_USER', value: 'zemzemjemal4@gmail.com' },
  { key: 'GMAIL_APP_PASSWORD', value: 'dbmfujyedsassxgs' },
];

for (const v of vars) {
  const res = await fetch(
    `https://api.vercel.com/v10/projects/${PROJECT}/env?teamId=${TEAM}&upsert=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: v.key,
        value: v.value,
        type: 'encrypted',
        target: ['production', 'preview'],
      }),
    }
  );
  const data = await res.json();
  if (res.ok) {
    console.log(`✓ Set ${v.key}`);
  } else {
    console.error(`✗ Failed ${v.key}:`, data.error?.message ?? JSON.stringify(data));
  }
}
