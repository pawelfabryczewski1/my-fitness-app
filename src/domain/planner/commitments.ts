// Training elsewhere, games and busy time: which dates a rule gives, and edits of one date, the rest or all of them.
// Rules are kept as local wall time in their own zone, so 19:00 stays 19:00 when the clocks change.
import { ulid } from 'ulid';
import { diffDays, isTime, plusDays, weekdayOf, zonedToUtc } from '../calendar/time';
import type { EditScope } from '../calendar/schedule';
import type { Commitment, CommitmentException, CommitmentFields, CommitmentLog, Occurrence, WeeklyRepeat } from './types';

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const max = (a: string, b: string) => (a > b ? a : b);
const min = (a: string, b: string) => (a < b ? a : b);

/** The dates of a rule between two dates (both included). Looks only at the weeks asked for, however old the rule is. */
export function ruleDates(start: string, r: WeeklyRepeat, from: string, to: string): string[] {
  const days = [...new Set(r.byDay.length ? r.byDay : [weekdayOf(start)])].sort();
  const step = Math.max(1, r.interval) * 7;
  const monday = plusDays(start, -weekdayOf(start));
  const last = r.until ? min(to, r.until) : to;
  let left = r.count ?? Infinity;
  const out: string[] = [];
  // Only a number of times has to be counted from the beginning; anything else starts at the first week needed.
  const skip = r.count === undefined && from > monday ? Math.floor(diffDays(monday, from) / step) : 0;
  for (let week = plusDays(monday, skip * step); week <= last && left > 0; week = plusDays(week, step)) {
    for (const d of days) {
      const date = plusDays(week, d);
      if (date < start) continue;
      if (left-- <= 0 || date > last) return out;
      if (date >= from) out.push(date);
    }
  }
  return out;
}

const generates = (c: Pick<Commitment, 'date' | 'repeat'>, key: string) => (c.repeat ? ruleDates(c.date, c.repeat, key, key).length > 0 : key === c.date);

export function occurrenceOf(c: Commitment, key: string): Occurrence | undefined {
  const x = c.exceptions?.[key];
  if (x?.cancelled) return undefined;
  const { cancelled: _, ...own } = (x ?? {}) as Exclude<CommitmentException, { cancelled: true }>;
  const f: CommitmentFields = {
    kind: c.kind, title: c.title, sport: c.sport, note: c.note, startTime: c.startTime, endTime: c.endTime, allDay: c.allDay, days: c.days,
    beforeMin: c.beforeMin, afterMin: c.afterMin, reminder: c.reminder, effort: c.effort, playMin: c.playMin, date: key, ...own,
  };
  // One that was logged without being planned takes as long as you said, and has a place in the day only with a start.
  const whole = f.allDay || !f.startTime || (!f.endTime && !c.adhoc);
  const start = zonedToUtc(f.date, whole ? '00:00' : f.startTime!, c.timeZone);
  const length = c.logs?.[key]?.minutes;
  const end = c.adhoc && !whole ? start + (length ?? 0) * 60_000 : whole ? zonedToUtc(plusDays(f.date, Math.max(1, f.days ?? 1)), '00:00', c.timeZone)
    : zonedToUtc(f.endTime! <= f.startTime! ? plusDays(f.date, 1) : f.date, f.endTime!, c.timeZone);
  return {
    ...f, allDay: whole, id: `${c.id}|${key}`, commitmentId: c.id, key, timeZone: c.timeZone, start, end,
    blockStart: start - f.beforeMin * 60_000, blockEnd: end + f.afterMin * 60_000, repeats: !!c.repeat, ...(c.adhoc && { adhoc: true }), changed: !!x, ownEffort: (own as Partial<CommitmentFields>).effort !== undefined && own.effort !== c.effort, log: c.logs?.[key],
  };
}

/** Every date of a commitment that touches the days asked for, also one moved here from elsewhere. */
export function occurrences(c: Commitment, from: string, to: string): Occurrence[] {
  if (c.deletedAt) return [];
  // A block can begin days earlier, and reach over midnight with the time after it.
  const early = plusDays(from, -(c.allDay ? Math.max(1, c.days ?? 1) : 1) - 1);
  const late = plusDays(to, 1);
  const keys = new Set(c.repeat ? ruleDates(c.date, c.repeat, early, late) : [c.date]);
  for (const k of Object.keys(c.exceptions ?? {})) if (generates(c, k)) keys.add(k);
  const a = zonedToUtc(from, '00:00', c.timeZone);
  const b = zonedToUtc(plusDays(to, 1), '00:00', c.timeZone);
  return [...keys].flatMap((k) => occurrenceOf(c, k) ?? []).filter((o) => o.blockStart < b && o.blockEnd > a).sort((x, y) => x.start - y.start);
}
export const allOccurrences = (list: Commitment[], from: string, to: string) => list.flatMap((c) => occurrences(c, from, to)).sort((x, y) => x.start - y.start || x.id.localeCompare(y.id));

// ---------- checking ----------

export type CommitmentError = 'title' | 'date' | 'time' | 'sameTime' | 'days' | 'until' | 'none';
export function commitmentError(c: Pick<Commitment, keyof CommitmentFields | 'repeat' | 'adhoc'>): CommitmentError | undefined {
  if (!c.title.trim()) return 'title';
  if (!isoDate.test(c.date)) return 'date';
  if (c.adhoc) return c.startTime === undefined || isTime(c.startTime) ? undefined : 'time';
  if (!c.allDay) {
    if (!isTime(c.startTime ?? '') || !isTime(c.endTime ?? '')) return 'time';
    if (c.startTime === c.endTime) return 'sameTime';
  }
  if (c.repeat) {
    if (!c.repeat.byDay.length) return 'days';
    if (c.repeat.until !== undefined && (!isoDate.test(c.repeat.until) || c.repeat.until < c.date)) return 'until';
    if (!ruleDates(c.date, c.repeat, c.date, plusDays(c.date, 7 * c.repeat.interval + 7)).length) return 'none';
  }
  return undefined;
}

export function newCommitment(f: CommitmentFields & { timeZone: string; repeat?: WeeklyRepeat; adhoc?: boolean }, now = Date.now()): Commitment {
  return tidy({ ...f, id: ulid(), createdAt: now, updatedAt: now });
}

function tidy(c: Commitment): Commitment {
  const out = { ...c, title: c.title.trim(), sport: c.sport?.trim() || undefined, note: c.note?.trim() || undefined, allDay: c.allDay && c.kind === 'busy' };
  if (out.allDay) { out.startTime = undefined; out.endTime = undefined; } else out.days = undefined;
  return out;
}

/** Keeps what belongs to dates the rule still gives. */
function keysOf<T>(m: Record<string, T> | undefined, test: (key: string) => boolean): Record<string, T> | undefined {
  const kept = Object.entries(m ?? {}).filter(([k]) => test(k));
  return kept.length ? Object.fromEntries(kept) : undefined;
}

export type CommitmentPatch = Partial<CommitmentFields> & { repeat?: WeeklyRepeat };

/** The rows to write. "Following" ends the old series the day before and starts a new one, which takes over later exceptions and logs. */
export function editCommitment(c: Commitment, key: string, patch: CommitmentPatch, scope: EditScope, now = Date.now(), id = ulid()): Commitment[] {
  if (!c.repeat) {
    // It may become a series; what was logged stays with its date.
    const next = tidy({ ...c, ...patch, updatedAt: now });
    const log = c.logs?.[c.date];
    return [{ ...next, exceptions: undefined, logs: log && { [next.date]: log } }];
  }
  if (scope === 'this') {
    const { repeat: _, ...own } = patch;
    const before = c.exceptions?.[key];
    const x = { ...(before?.cancelled ? {} : before), ...own } as CommitmentException;
    return [{ ...c, exceptions: { ...c.exceptions, [key]: x }, updatedAt: now }];
  }
  const { date: _, ...rest } = patch;
  const first = !ruleDates(c.date, c.repeat, c.date, plusDays(key, -1)).length;
  if (scope === 'all' || first) {
    const next = tidy({ ...c, ...rest, updatedAt: now });
    return [{ ...next, exceptions: keysOf(c.exceptions, (k) => generates(next, k)) }];
  }
  const before = ruleDates(c.date, c.repeat, c.date, plusDays(key, -1)).length;
  const repeat = { ...(rest.repeat ?? c.repeat) };
  // The number of times was for the whole series, unless you just set a new one.
  if (repeat.count !== undefined && repeat.count === c.repeat.count) repeat.count = Math.max(1, repeat.count - before);
  const next = tidy({ ...c, ...rest, id, repeat, date: key, splitFrom: c.id, createdAt: now, updatedAt: now });
  next.exceptions = keysOf(c.exceptions, (k) => k >= key && generates(next, k));
  next.logs = keysOf(c.logs, (k) => k >= key);
  return [endBefore(c, key, now), next];
}

function endBefore(c: Commitment, key: string, now: number): Commitment {
  const { count: _, ...rule } = c.repeat!;
  const last = plusDays(key, -1);
  return { ...c, repeat: { ...rule, until: rule.until ? min(rule.until, last) : last }, exceptions: keysOf(c.exceptions, (k) => k < key), logs: keysOf(c.logs, (k) => k < key), updatedAt: now };
}

export function removeCommitment(c: Commitment, key: string, scope: EditScope, now = Date.now()): Commitment[] {
  if (!c.repeat || scope === 'all') return [{ ...c, deletedAt: now, updatedAt: now }];
  if (scope === 'this') return [cancelDates(c, [key], now)];
  if (!ruleDates(c.date, c.repeat, c.date, plusDays(key, -1)).length) return [{ ...c, deletedAt: now, updatedAt: now }];
  return [endBefore(c, key, now)];
}

export const cancelDates = (c: Commitment, keys: string[], now = Date.now()): Commitment =>
  (c.repeat ? { ...c, exceptions: { ...c.exceptions, ...Object.fromEntries(keys.map((k) => [k, { cancelled: true as const }])) }, updatedAt: now } : { ...c, deletedAt: now, updatedAt: now });

export const logCommitment = (c: Commitment, key: string, log: CommitmentLog | undefined, now = Date.now()): Commitment => {
  const logs = { ...c.logs };
  if (log) logs[key] = log; else delete logs[key];
  return { ...c, logs, updatedAt: now };
};

// ---------- two commitments at the same time ----------

export interface Clash { mine: Occurrence; other: Occurrence }
/**
 * Dates on which commitments overlap, from `today` on. Two weekly rules repeat the same pattern after a few weeks, so a year
 * from the day both run covers them for good; dates that were moved, and single ones, are looked at wherever they are.
 */
export function clashes(mine: Commitment[], others: Commitment[], today: string, limit = 60): Clash[] {
  const out = new Map<string, Clash>();
  for (const c of mine) for (const o of others) {
    if (o.deletedAt || c.deletedAt || o.id === c.id || o.adhoc || c.adhoc) continue;
    const spans: [string, string][] = [];
    const special = (x: Commitment) => [...(x.repeat ? [] : [x.date]), ...Object.values(x.exceptions ?? {}).flatMap((e) => (e.cancelled || !e.date ? [] : [e.date]))];
    if (c.repeat && o.repeat) { const from = max(today, max(c.date, o.date)); spans.push([from, plusDays(from, 371)]); }
    for (const d of [...special(c), ...special(o)]) if (d >= plusDays(today, -1)) spans.push([d, plusDays(d, Math.max(1, c.days ?? 1, o.days ?? 1))]);
    for (const [from, to] of spans) {
      const theirs = occurrences(o, from, to);
      for (const a of occurrences(c, from, to)) for (const b of theirs) {
        if (a.date >= today && a.blockStart < b.blockEnd && b.blockStart < a.blockEnd) out.set(`${a.id} ${b.id}`, { mine: a, other: b });
      }
    }
  }
  return [...out.values()].sort((a, b) => a.mine.start - b.mine.start).slice(0, limit);
}
