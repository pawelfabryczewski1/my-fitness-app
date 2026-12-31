// When is there room? Training hours minus everything that holds time.
import { dateIn, hhmm, minutesOf, plusDays, timeIn, weekdayOf, zonedToUtc } from '../calendar/time';
import { holds, overlaps, type PlanItem } from './plan';
import type { PlannerSettings, TrainingWindow } from './types';

/** Without hours of your own: the whole day but the night. */
export const DEFAULT_WINDOW = { from: '06:00', to: '22:00' };
const STEP = 5 * 60_000;
const SHORTEST = 5 * 60_000;
const NOON = 12 * 60;

export function windowsFor(date: string, p: PlannerSettings | undefined): Pick<TrainingWindow, 'from' | 'to'>[] {
  const all = p?.windows ?? [];
  const own = all.filter((w) => w.date === date);
  // A date with hours of its own; from = to means none that day.
  if (own.length) return own.filter((w) => w.from < w.to);
  const weekly = all.filter((w) => !w.date);
  if (!weekly.length) return [DEFAULT_WINDOW];
  const day = weekdayOf(date);
  const merged: { from: string; to: string }[] = [];
  for (const w of weekly.filter((x) => x.days?.includes(day) && x.from < x.to).sort((a, b) => a.from.localeCompare(b.from))) {
    const last = merged.at(-1);
    if (last && w.from <= last.to) { if (w.to > last.to) last.to = w.to; } else merged.push({ from: w.from, to: w.to });
  }
  return merged;
}

export interface Gap {
  start: number;
  end: number;
  from: string;
  to: string;
  /** What ends or begins at its edges; missing = your training hours do. */
  after?: PlanItem;
  before?: PlanItem;
}

/** Free time on one day, inside your training hours and from `now` on. */
export function freeGaps(date: string, items: PlanItem[], p: PlannerSettings | undefined, timeZone: string, now = 0): Gap[] {
  const blocks = items.filter(holds).sort((a, b) => a.blockStart! - b.blockStart!);
  const out: Gap[] = [];
  for (const w of windowsFor(date, p)) {
    let at = zonedToUtc(date, w.from, timeZone);
    const end = zonedToUtc(date, w.to, timeZone);
    let after: PlanItem | undefined;
    if (now > at) { at = Math.ceil(now / STEP) * STEP; }
    const push = (to: number, before?: PlanItem) => {
      if (to - at >= SHORTEST) out.push({ start: at, end: to, from: timeIn(at, timeZone), to: timeIn(to, timeZone), after, before });
    };
    for (const b of blocks) {
      if (b.blockEnd! <= at) continue;
      if (b.blockStart! >= end) break;
      push(Math.min(b.blockStart!, end), b);
      if (b.blockEnd! > at) { at = b.blockEnd!; after = b; }
    }
    push(end);
  }
  return out;
}

export interface Room {
  /** What is there already at that time. */
  conflict?: PlanItem;
  /** Latest finish. */
  until: number;
  seconds: number;
  next?: PlanItem;
}
/** From a chosen start: how long until the next thing, at most until midnight. Your training hours are a wish, not a limit, once you pick a time yourself. */
export function roomFrom(start: number, items: PlanItem[], timeZone: string): Room {
  const midnight = zonedToUtc(plusDays(dateIn(start, timeZone), 1), '00:00', timeZone);
  const blocks = items.filter(holds);
  const conflict = blocks.find((b) => b.blockStart! <= start && start < b.blockEnd!);
  if (conflict) return { conflict, until: start, seconds: 0 };
  const next = blocks.filter((b) => b.blockStart! > start).sort((a, b) => a.blockStart! - b.blockStart!)[0];
  const until = next ? Math.min(next.blockStart!, midnight) : midnight;
  return { until, seconds: (until - start) / 1000, next: next && next.blockStart! <= midnight ? next : undefined };
}
export const conflictAt = (start: number, seconds: number, items: PlanItem[]) => items.find((b) => holds(b) && overlaps({ start, end: start + seconds * 1000 }, b));

export type Lane = 'am' | 'pm';
export const laneOf = (time: string): Lane => (minutesOf(time) < NOON ? 'am' : 'pm');
/** Kept between a workout and what follows, when an earlier time has to do. */
const EASE = 30 * 60_000;

/** One start in each gap, best first: at the preferred time or as soon as possible after it, then the closest ones before it. All on 5-minute marks. */
function startsIn(gaps: Gap[], seconds: number, wish?: number): { at: number; gap: Gap }[] {
  const later: { at: number; gap: Gap }[] = [];
  const earlier: { at: number; gap: Gap }[] = [];
  for (const gap of gaps) {
    const last = gap.end - seconds * 1000;
    const first = Math.ceil(gap.start / STEP) * STEP;
    if (first > last) continue;
    if (wish === undefined) later.push({ at: first, gap });
    else if (wish >= gap.start && wish <= last) later.push({ at: wish, gap });
    else if (first > wish) later.push({ at: first, gap });
    else earlier.unshift({ at: Math.max(first, Math.floor((last - (gap.before ? EASE : 0)) / STEP) * STEP), gap });
  }
  return [...later, ...earlier];
}

/** A start on this day, as close to the preferred time as there is room. `lane` keeps it before or after noon. */
export function bestStart(date: string, seconds: number, gaps: Gap[], timeZone: string, prefer?: string, lane?: Lane): { start: number; time: string } | undefined {
  const noon = zonedToUtc(date, '12:00', timeZone);
  const usable = lane === 'pm' ? gaps.filter((g) => g.end > noon).map((g) => ({ ...g, start: Math.max(g.start, noon) }))
    : lane === 'am' ? gaps.filter((g) => g.start < noon).map((g) => ({ ...g, end: Math.min(g.end, noon + seconds * 1000 - 60_000) })) : gaps;
  const [best] = startsIn(usable, seconds, prefer ? zonedToUtc(date, prefer, timeZone) : undefined);
  return best && { start: best.at, time: timeIn(best.at, timeZone) };
}

export interface FreeTime { date: string; time: string; start: number; end: number; before?: PlanItem }
/** The next free times for a workout, one per gap, skipping rest days. Says only that the calendar is free then. */
export function findTimes(seconds: number, from: string, itemsOf: (date: string) => PlanItem[], p: PlannerSettings | undefined, timeZone: string, now: number, opts: { count?: number; days?: number; isRest?: (date: string) => boolean; prefer?: string } = {}): FreeTime[] {
  const { count = 3, days = 28, isRest = () => false, prefer } = opts;
  const out: FreeTime[] = [];
  for (let i = 0, date = from; i < days && out.length < count; i++, date = plusDays(date, 1)) {
    if (isRest(date)) continue;
    for (const { at, gap } of startsIn(freeGaps(date, itemsOf(date), p, timeZone, now), seconds, prefer ? zonedToUtc(date, prefer, timeZone) : undefined)) {
      if (out.length < count) out.push({ date, time: timeIn(at, timeZone), start: at, end: at + seconds * 1000, before: gap.before });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
export const plusMinutes = (time: string, n: number) => hhmm((minutesOf(time) + n + 1440) % 1440);
