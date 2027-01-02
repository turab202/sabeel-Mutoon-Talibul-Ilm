/**
 * One-off backfill: expand the already-published weekly portion pack for batch
 * SN-B06 (week 10) into the full week's assignment rows — 7 daily_thathbeet
 * rows (Sun–Sat of the published week, all sharing the schedule's daily
 * portion label, each due by the batch's daily submission time) plus one
 * weekly_thathbeet row (cumulative revision portion, due end of Saturday).
 *
 * Idempotent: existing (category, assigned_date) rows linked to the pack are
 * detected and skipped, so re-running inserts nothing. No schema changes and
 * no renumbering of existing data (pack week 10 vs schedule week 1 divergence
 * is preserved; inserted rows use the pack's week 10).
 *
 * Usage: node scripts/backfill-week-assignments.mjs
 */
import pkg from 'pg';
import { config } from 'dotenv';

config({ path: '.env.local', override: true });
const { Client } = pkg;

const BATCH_ID = '04309f2e-b173-4cec-b986-07e83c8c7998';
const PACK_ID = '7ea6303b-d3dc-4c21-bf8d-37894b6e6111';

/** pg returns `date` columns as JS Dates at local midnight — read the local
 * calendar parts so the stored date never drifts by the host timezone. */
function isoDate(value) {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

function normalizeTimeZone(raw) {
  const candidate = String(raw ?? '').split(' (')[0].trim();
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

function zoneOffsetMs(instant, timeZone) {
  const dt = new Date(instant);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = {};
  for (const part of fmt.formatToParts(dt)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - instant;
}

function parseDeadline(text) {
  const match = typeof text === 'string' ? text.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i) : null;
  if (!match) return { hours: 23, minutes: 59 };
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return { hours: 23, minutes: 59 };
  }
  return { hours, minutes };
}

function dueDateUtc(dateStr, deadlineText, timeZone) {
  const { hours, minutes } = parseDeadline(deadlineText);
  const wallUtc = Date.parse(
    `${dateStr}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00Z`
  );
  return new Date(wallUtc - zoneOffsetMs(wallUtc, timeZone));
}

function weekWindowContaining(dateStr) {
  const base = new Date(`${dateStr}T00:00:00Z`);
  const start = new Date(base);
  start.setUTCDate(start.getUTCDate() - base.getUTCDay());
  const dates = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

// A pack published on Saturday targets the following study week.
function publishedWeekWindow(publishedAt) {
  const base = new Date(`${publishedAt}T00:00:00Z`);
  const anchor = base.getUTCDay() === 6 ? new Date(base.getTime() + 86400000) : base;
  return weekWindowContaining(anchor.toISOString().slice(0, 10));
}

function weekdayLabel(dateStr) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(
    new Date(`${dateStr}T00:00:00Z`)
  );
}

const INSERT_SQL = `
  INSERT INTO assignments (
    batch_id, course_id, mutoon_id, weekly_portion_id, category, source, cadence,
    title, portion_label, arabic_excerpt, assigned_date, day_label,
    week_start_date, week_end_date, due_date, week_number, created_by
  ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
  RETURNING id, category, assigned_date, portion_label, due_date
`;

const client = new Client({
  connectionString: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const inserted = [];
let skipped = 0;
try {
  await client.query('BEGIN');

  const pack = (
    await client.query(
      `SELECT id, batch_id, course_id, mutoon_id, week_number, portion_label,
              published_at, arabic_text_slide
         FROM weekly_portion_packs WHERE id = $1`,
      [PACK_ID]
    )
  ).rows[0];
  if (!pack) throw new Error(`Pack ${PACK_ID} not found`);

  const existingRows = (
    await client.query(
      `SELECT id, category, assigned_date, week_number, course_id, mutoon_id, created_by
         FROM assignments WHERE weekly_portion_id = $1`,
      [PACK_ID]
    )
  ).rows;
  const chosen = existingRows[0];
  if (!chosen) {
    throw new Error(`No existing assignment row linked to pack ${PACK_ID} — nothing to mirror`);
  }
  const taken = new Set(existingRows.map((r) => `${r.category}|${isoDate(r.assigned_date)}`));

  const batch = (
    await client.query('SELECT time_zone FROM batches WHERE id = $1', [BATCH_ID])
  ).rows[0];
  const timeZone = normalizeTimeZone(batch?.time_zone);

  const dates = publishedWeekWindow(isoDate(pack.published_at));
  const weekStart = dates[0];
  const weekEnd = dates[6];

  const scheduleRows = (
    await client.query(
      `SELECT date, day_label, submission_deadline, daily_thathbeet_portion,
              weekly_thathbeet_portion
         FROM study_schedules
        WHERE batch_id = $1 AND (week_number = $2 OR date BETWEEN $3 AND $4)
        ORDER BY date`,
      [BATCH_ID, pack.week_number, weekStart, weekEnd]
    )
  ).rows;

  const dailySchedule = scheduleRows.find((r) => String(r.daily_thathbeet_portion ?? '').trim());
  const dailyPortion =
    String(dailySchedule?.daily_thathbeet_portion ?? '').trim() || pack.portion_label;
  const dailyDeadline = dailySchedule?.submission_deadline ?? null;

  const weeklySchedule = scheduleRows.find((r) =>
    String(r.weekly_thathbeet_portion ?? '').trim()
  );
  const weeklyPortion =
    String(weeklySchedule?.weekly_thathbeet_portion ?? '').trim() || pack.portion_label;

  const excerpt = String(pack.arabic_text_slide ?? '').slice(0, 500) || pack.portion_label;

  async function insertAssignment(row) {
    const result = await client.query(INSERT_SQL, [
      row.batchId,
      row.courseId,
      row.mutoonId,
      row.weeklyPortionId,
      row.category,
      row.source,
      row.cadence,
      row.title,
      row.portionLabel,
      row.arabicExcerpt,
      row.assignedDate,
      row.dayLabel ?? null,
      row.weekStartDate,
      row.weekEndDate,
      row.dueDate instanceof Date ? row.dueDate.toISOString() : row.dueDate,
      row.weekNumber,
      row.createdBy ?? null,
    ]);
    inserted.push(result.rows[0]);
  }

  // 7 daily rows — one per study day (Sun–Sat), same revision portion each day.
  for (const date of dates) {
    if (taken.has(`daily_thathbeet|${date}`)) {
      skipped += 1;
      continue;
    }
    const dayLabel = weekdayLabel(date);
    await insertAssignment({
      batchId: BATCH_ID,
      courseId: pack.course_id,
      mutoonId: pack.mutoon_id,
      weeklyPortionId: pack.id,
      category: 'daily_thathbeet',
      source: 'weekly_portion',
      cadence: 'daily',
      title: `Week ${pack.week_number} Daily Thathbeet — ${dayLabel} ${date}`,
      portionLabel: dailyPortion,
      arabicExcerpt: excerpt,
      assignedDate: date,
      dayLabel,
      weekStartDate: weekStart,
      weekEndDate: weekEnd,
      dueDate: dueDateUtc(date, dailyDeadline, timeZone),
      weekNumber: pack.week_number,
      createdBy: chosen.created_by,
    });
  }

  // 1 weekly row — cumulative revision, due end of Saturday.
  if (!taken.has(`weekly_thathbeet|${isoDate(pack.published_at)}`)) {
    await insertAssignment({
      batchId: BATCH_ID,
      courseId: pack.course_id,
      mutoonId: pack.mutoon_id,
      weeklyPortionId: pack.id,
      category: 'weekly_thathbeet',
      source: 'weekly_portion',
      cadence: 'weekly_once',
      title: `Week ${pack.week_number} Weekly Thathbeet — ${weeklyPortion}`,
      portionLabel: weeklyPortion,
      arabicExcerpt: excerpt,
      assignedDate: isoDate(pack.published_at),
      weekStartDate: weekStart,
      weekEndDate: weekEnd,
      dueDate: dueDateUtc(weekEnd, weeklySchedule?.submission_deadline ?? null, timeZone),
      weekNumber: pack.week_number,
      createdBy: chosen.created_by,
    });
  } else {
    skipped += 1;
  }

  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}

console.log(`Backfill for pack ${PACK_ID} (batch ${BATCH_ID}, week 10):`);
for (const row of inserted) {
  console.log(
    `  inserted ${row.category} assigned_date=${isoDate(row.assigned_date)} id=${row.id} portion="${row.portion_label}" due=${row.due_date instanceof Date ? row.due_date.toISOString() : row.due_date}`
  );
}
console.log(`Inserted rows: ${inserted.length}; skipped existing: ${skipped}`);
