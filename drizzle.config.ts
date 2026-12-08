import type { Config } from 'drizzle-kit';
import * as dotenv from 'dotenv';

// Load .env.local for local development (drizzle-kit does not load Next.js env files)
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

export default {
  schema: './db/schema/index.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DIRECT_DATABASE_URL!,
  },
} satisfies Config;
