/**
 * Quick smoke test for the real login endpoint.
 * Run while the Next.js dev server is running (npm run dev).
 *
 * Usage: node scripts/test-login.mjs
 */
import { config } from 'dotenv';
config({ path: '.env.local', override: true });

const BASE = process.env.APP_URL ?? 'http://localhost:3000';

async function testLogin() {
  console.log(`Testing POST ${BASE}/api/auth/login`);

  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@sabeelunnajaah.org',
      password: process.argv[2] ?? 'ENTER_PASSWORD_HERE',
    }),
  });

  const body = await res.json();

  if (res.ok) {
    console.log('\n✅ Login successful!');
    console.log(`   User:  ${body.user.fullName} (${body.user.role})`);
    console.log(`   Email: ${body.user.email}`);
    console.log(`   Token: ${body.accessToken.slice(0, 40)}...`);

    // Test /me with the token
    const meRes = await fetch(`${BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${body.accessToken}` },
    });
    const me = await meRes.json();
    console.log('\n✅ /me response:');
    console.log(`   id:    ${me.id}`);
    console.log(`   email: ${me.email}`);
    console.log(`   role:  ${me.role}`);
  } else {
    console.error('\n❌ Login failed:', res.status, body);
  }
}

testLogin().catch(e => {
  console.error('Error:', e.message);
  console.log('\nMake sure the Next.js dev server is running: npm run dev');
});
