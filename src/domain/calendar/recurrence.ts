// The part of RFC 5545 RRULE the app needs: every N days, or weekly on chosen weekdays,
// ending on a date (UNTIL) or after a number of times (COUNT). Expansion works on plain dates,
// so a 07:00 workout stays at 07:00 across daylight-saving changes.
import { diffDays, plusDays, weekdayOf } from './time';

export interface Recurrence {
  freq: 'daily' | 'weekly';
  interval: number;
  /** Weekly only. 0 = Monday … 6 = Sunday. Missing = the start date's weekday. */
  byDay?: number[];
  count?: number;
  /** YYYY-MM-DD, inclusive. */
  until?: string;
}

const DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
/** Hard cap so a typo can't create thousands of entries. */
export const MAX_OCCURRENCES = 366;

export function toRRule(r: Recurrence): string {
  const parts = [`FREQ=${r.freq === 'daily' ? 'DAILY' : 'WEEKLY'}`];
  if (r.interval > 1) parts.push(`INTERVAL=${r.interval}`);
  if (r.freq === 'weekly' && r.byDay?.length) parts.push(`BYDAY=${[...r.byDay].sort().map((d) => DAYS[d]).join(',')}`);
  if (r.count) parts.push(`COUNT=${r.count}`);
  else if (r.until) parts.push(`UNTIL=${r.until.replaceAll('-', '')}`);
  return parts.join(';');
}

export function parseRRule(s: string): Recurrence | null {
  const kv = new Map(s.replace(/^RRULE:/i, '').split(';').map((p) => p.split('=') as [string, string]).map(([k, v]) => [k?.toUpperCase(), v ?? '']));
  const f = kv.get('FREQ');
  if (f !== 'DAILY' && f !== 'WEEKLY') return null;
  const r: Recurrence = { freq: f === 'DAILY' ? 'daily' : 'weekly', interval: Math.max(1, Number(kv.get('INTERVAL') ?? 1) || 1) };
  const by = kv.get('BYDAY');
  if (by) r.byDay = by.split(',').map((d) => DAYS.indexOf(d.slice(-2).toUpperCase())).filter((d) => d >= 0);
  if (kv.get('COUNT')) r.count = Number(kv.get('COUNT'));
  const u = kv.get('UNTIL');
  if (u && /^\d{8}/.test(u)) r.until = `${u.slice(0, 4)}-${u.slice(4, 6)}-${u.slice(6, 8)}`;
  return r;
}

/** Every date of the series, starting at `start` (which always counts if it matches). */
export function expand(start: string, r: Recurrence, max = MAX_OCCURRENCES): string[] {
  const limit = Math.min(max, r.count ?? max);
  const out: string[] = [];
  if (r.freq === 'daily') {
    for (let d = start; out.length < limit; d = plusDays(d, r.interval)) {
      if (r.until && d > r.until) break;
      out.push(d);
    }
    return out;
  }
  const days = new Set(r.byDay?.length ? r.byDay : [weekdayOf(start)]);
  const startMonday = plusDays(start, -weekdayOf(start));
  // Walk day by day; only weeks that are a multiple of `interval` from the start week count.
  for (let d = start, guard = 0; out.length < limit && guard < 7 * r.interval * MAX_OCCURRENCES; d = plusDays(d, 1), guard++) {
    if (r.until && d > r.until) break;
    const week = Math.floor(diffDays(startMonday, d) / 7);
    if (week % r.interval === 0 && days.has(weekdayOf(d))) out.push(d);
  }
  return out;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** "Every Mon, Wed, Fri · 12 times" */
export function describe(r: Recurrence): string {
  const what = r.freq === 'daily'
    ? (r.interval === 1 ? 'Every day' : `Every ${r.interval} days`)
    : `${r.interval > 1 ? `Every ${r.interval} weeks on` : 'Every'} ${(r.byDay?.length ? [...r.byDay].sort() : []).map((d) => DAY_NAMES[d]).join(', ') || 'week'}`;
  const end = r.count ? ` · ${r.count} times` : r.until ? ` · until ${r.until}` : '';
  return what + end;
}
