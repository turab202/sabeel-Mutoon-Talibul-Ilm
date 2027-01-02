/**
 * Timezone / week-window helpers for assignment scheduling.
 *
 * Pure functions only — no DB access — so both API routes and maintenance
 * scripts can reuse the same date semantics.
 */

/**
 * Batches store display strings like `Asia/Karachi (PKT UTC+5)`, which Intl
 * rejects. Strip the parenthetical suffix and validate the IANA name, falling
 * back to UTC when it is unusable.
 */
export function normalizeTimeZone(raw: string | null | undefined): string {
  if (!raw) return 'UTC';
  const candidate = raw.split(' (')[0].trim();
  if (!candidate) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return candidate;
  } catch {
    return 'UTC';
  }
}

/** Local calendar date (YYYY-MM-DD) for the given IANA timezone at "now". */
export function localDateString(timeZone: string): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(new Date());
}

export interface WeekWindow {
  weekStart: string;
  weekEnd: string;
  dates: string[];
}

/**
 * Sunday–Saturday window containing the given ISO date. Uses plain UTC date
 * arithmetic on the date string itself — no timezone conversion involved.
 */
export function weekWindowContaining(dateStr: string): WeekWindow {
  const base = new Date(`${dateStr}T00:00:00Z`);
  const start = new Date(base);
  start.setUTCDate(start.getUTCDate() - base.getUTCDay());
  const dates: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return { weekStart: dates[0], weekEnd: dates[6], dates };
}

/** English weekday name for an ISO date string. */
export function weekdayLabel(dateStr: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
  }).format(new Date(`${dateStr}T00:00:00Z`));
}

/**
 * Study week (Sun–Sat) a published pack targets. A pack published on Saturday
 * belongs to the following study week — its material is for the students'
 * next Sun–Sat cycle — so the window rolls forward one day before resolving.
 */
export function publishedWeekWindow(publishedAt: string): WeekWindow {
  const base = new Date(`${publishedAt}T00:00:00Z`);
  const anchor =
    base.getUTCDay() === 6 ? new Date(base.getTime() + 86_400_000) : base;
  return weekWindowContaining(anchor.toISOString().slice(0, 10));
}

function parseDeadline(deadlineText: string | null | undefined): {
  hours: number;
  minutes: number;
} {
  const match =
    typeof deadlineText === 'string'
      ? deadlineText.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i)
      : null;
  if (!match) return { hours: 23, minutes: 59 };
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toLowerCase();
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return { hours: 23, minutes: 59 };
  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return { hours: 23, minutes: 59 };
  }
  return { hours, minutes };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Offset (ms) between UTC wall-clock and the target timezone's wall clock at
 * the given instant. Positive means the zone is east of UTC.
 */
function zoneOffsetMs(instant: number, timeZone: string): number {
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
  const parts: Record<string, string> = {};
  for (const part of fmt.formatToParts(dt)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  const asUtc = Date.UTC(
    parseInt(parts.year, 10),
    parseInt(parts.month, 10) - 1,
    parseInt(parts.day, 10),
    parseInt(parts.hour, 10) % 24,
    parseInt(parts.minute, 10),
    parseInt(parts.second, 10),
  );
  return asUtc - instant;
}

/**
 * UTC instant for a local wall-clock deadline on the given date in the given
 * timezone. Leniently parses `HH:MM` / `h:MM AM/PM` deadline text and defaults
 * to end of day (23:59) when it does not parse.
 */
export function dueDateUtc(
  dateStr: string,
  deadlineText: string | null | undefined,
  timeZone: string,
): Date {
  const tz = normalizeTimeZone(timeZone);
  const { hours, minutes } = parseDeadline(deadlineText);
  const wallUtc = Date.parse(`${dateStr}T${pad2(hours)}:${pad2(minutes)}:00Z`);
  const offset = zoneOffsetMs(wallUtc, tz);
  return new Date(wallUtc - offset);
}
