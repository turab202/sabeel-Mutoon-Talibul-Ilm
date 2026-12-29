import pkg from 'pg';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });

const { Client } = pkg;

const BATCH1_ID = '98073921-c04a-45a9-94a7-df30963c11ae';

const groups = [
  {
    name: 'Group 1',
    batchId: BATCH1_ID,
    dayOfWeek: 'Saturday',
    timeUtc: '15:30',
    displaySchedule: 'Saturday 8:30pm Pakistan time',
    timeZone: 'Asia/Karachi',
    zoomLink: 'https://us06web.zoom.us/j/7364533982?pwd=pKchhEHzDepkpg7O5AVaf3lVyZdsyc.1&omn=83062023919',
  },
  {
    name: 'Group 2',
    batchId: BATCH1_ID,
    dayOfWeek: 'Sunday',
    timeUtc: '06:00',
    displaySchedule: 'Sunday 9am KSA time',
    timeZone: 'Asia/Riyadh',
    zoomLink: 'https://us05web.zoom.us/j/82966957221?pwd=5uIkuqbcS016t79audWbbQDcBrITcb.1',
  },
  {
    name: 'Group 3',
    batchId: BATCH1_ID,
    dayOfWeek: 'Saturday',
    timeUtc: '03:00',
    displaySchedule: 'Saturday 6am KSA time',
    timeZone: 'Asia/Riyadh',
    zoomLink: 'https://us04web.zoom.us/j/74346910999?pwd=3QKMdNnT0SHU7K0N0Vr6bsuD2gogtN.1',
  },
];

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

for (const g of groups) {
  // Skip if already exists (idempotent)
  const existing = await client.query(
    'SELECT id FROM recital_groups WHERE name = $1 AND batch_id = $2',
    [g.name, g.batchId]
  );
  if (existing.rows.length > 0) {
    console.log(`already exists: ${g.name} — skipping`);
    continue;
  }
  const r = await client.query(
    `INSERT INTO recital_groups (batch_id, name, day_of_week, time_utc, display_schedule, time_zone, zoom_meeting_link)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, name`,
    [g.batchId, g.name, g.dayOfWeek, g.timeUtc, g.displaySchedule, g.timeZone, g.zoomLink]
  );
  console.log('seeded:', r.rows[0]);
}

await client.end();
console.log('done');
