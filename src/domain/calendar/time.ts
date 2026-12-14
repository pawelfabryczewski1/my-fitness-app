// Time zone maths for the calendar, with no library: Intl does the zone rules (DST included).
// Dates are 'YYYY-MM-DD' and times 'HH:mm' as the person sees them in their time zone.

export const DEFAULT_TZ = 'Europe/Warsaw';

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Wall-clock parts of a UTC instant in a time zone. */
export function zonedParts(utcMs: number, tz: string) {
  const p: Record<string, number> = {};
  for (const x of partsFmt(tz).formatToParts(new Date(utcMs))) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, min: p.minute, s: p.second };
}

/** Offset of the zone from UTC at that instant, in ms (Warsaw winter = +3 600 000). */
export function zoneOffsetMs(utcMs: number, tz: string): number {
  const z = zonedParts(utcMs, tz);
  const asUtc = Date.UTC(z.y, z.m - 1, z.d, z.h, z.min, z.s);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * UTC instant of a wall-clock date and time in a zone. A time that doesn't exist (the hour skipped
 * when clocks go forward) moves forward by that hour; a time that happens twice takes the first one.
 */
export function zonedToUtc(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  const target = `${date} ${time}`;
  const offsets = [...new Set([-86_400_000, 0, 86_400_000].map((d) => zoneOffsetMs(wall + d, tz)))];
  const fits = offsets.map((o) => wall - o).filter((u) => wallOf(u, tz) === target);
  if (fits.length) return Math.min(...fits);
  // Gap: clocks jump forward when the offset grows, so the smaller (before) offset lands an hour later.
  return wall - Math.min(...offsets);
}

function wallOf(utcMs: number, tz: string) {
  const z = zonedParts(utcMs, tz);
  return `${z.y}-${pad(z.m)}-${pad(z.d)} ${pad(z.h)}:${pad(z.min)}`;
}

/** 'YYYY-MM-DD' of an instant in a zone. */
export function dateIn(utcMs: number, tz: string): string {
  const z = zonedParts(utcMs, tz);
  return `${z.y}-${pad(z.m)}-${pad(z.d)}`;
}
/** 'HH:mm' of an instant in a zone. */
export function timeIn(utcMs: number, tz: string): string {
  const z = zonedParts(utcMs, tz);
  return `${pad(z.h)}:${pad(z.min)}`;
}

// ---------- plain calendar dates (no zone needed) ----------

const toUtcDay = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
const fromUtcDay = (ms: number) => { const x = new Date(ms); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; };

export const plusDays = (d: string, n: number) => fromUtcDay(toUtcDay(d) + n * 86_400_000);
export const diffDays = (a: string, b: string) => Math.round((toUtcDay(b) - toUtcDay(a)) / 86_400_000);
/** 0 = Monday … 6 = Sunday. */
export const weekdayOf = (d: string) => (new Date(toUtcDay(d)).getUTCDay() + 6) % 7;
/** Monday of the week containing d. */
export const mondayOf = (d: string) => plusDays(d, -weekdayOf(d));
export const firstOfMonth = (d: string) => `${d.slice(0, 7)}-01`;
export function plusMonths(d: string, n: number) {
  const [y, m] = d.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-01`;
}
/** 42 days (6 weeks, Monday first) covering the month of d. */
export function monthCells(d: string): string[] {
  const start = mondayOf(firstOfMonth(d));
  return Array.from({ length: 42 }, (_, i) => plusDays(start, i));
}

export const isTime = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const minutesOf = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const hhmm = (minutes: number) => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`;

/** Time zones the phone knows, with the default first. */
export function timeZones(): string[] {
  const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? [DEFAULT_TZ, 'UTC'];
  return [DEFAULT_TZ, ...all.filter((z) => z !== DEFAULT_TZ)];
}
