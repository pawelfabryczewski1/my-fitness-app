// Load levels and targets: how much a training, a day, a week or a month is on your own scale, and how it stands against what you
// wanted. Worked out whenever it is shown and never saved with a workout. It compares your own days and weeks; it is no medical advice.
import { plusDays, weekdayOf } from '../calendar/time';
import { loadFor, type Load, type LoadSum } from './load';
import { counts } from './stats';
import type { PlanItem } from './plan';
import { LOAD_LEVELS, type Dated, type LoadLevel, type LoadRange, type LoadScale, type LoadSettings, type LoadSteps, type LoadTargets, type PlannerSettings } from './types';

/** One solid training: 90 minutes, 75 of them productive; four of them make a week. */
export const START = { whole: 90, productive: 75, days: 4 } as const;
/** The efforts at which Medium, High and Very high begin. */
export const STEP_EFFORT: LoadSteps = { medium: 5, high: 7, veryHigh: 8 };
export const STEPS = ['medium', 'high', 'veryHigh'] as const;
/** Weeks in a month, the same for 28 and for 31 days. */
const MONTH = 52 / 12;
export const AU_MAX = 3000;

export interface Scale { whole: number; productive: number; days: number; day: LoadSteps; week: LoadSteps; month: LoadSteps }
const steps = (f: (k: (typeof STEPS)[number]) => number): LoadSteps => ({ medium: f('medium'), high: f('high'), veryHigh: f('veryHigh') });
/** A number you typed stays; every other one follows from the one before it. */
export function scaleOf(s: LoadScale = {}): Scale {
  const whole = s.whole ?? START.whole, productive = s.productive ?? START.productive, days = s.days ?? START.days;
  const day = steps((k) => s.day?.[k] ?? STEP_EFFORT[k] * productive);
  const week = steps((k) => s.week?.[k] ?? Math.round(day[k] * days));
  return { whole, productive, days, day, week, month: steps((k) => s.month?.[k] ?? Math.round(week[k] * MONTH)) };
}
export type ScaleError = { kind: 'productive' } | { kind: 'order'; of: 'day' | 'week' | 'month'; step: (typeof STEPS)[number] };
export function scaleError(s: Scale): ScaleError | undefined {
  if (s.productive > s.whole) return { kind: 'productive' };
  for (const of of ['day', 'week', 'month'] as const) {
    if (!(s[of].medium > 0)) return { kind: 'order', of, step: 'medium' };
    for (const [low, step] of [['medium', 'high'], ['high', 'veryHigh']] as const) if (!(s[of][step] > s[of][low])) return { kind: 'order', of, step };
  }
  return undefined;
}

// Sums of parts of minutes can end a hair under a whole number.
const HAIR = 1e-6;
/** A level begins at its number. Nothing at all has no level. */
export const levelOf = (au: number, s: LoadSteps): LoadLevel | undefined => (au <= 0 ? undefined : au + HAIR >= s.veryHigh ? 'veryHigh' : au + HAIR >= s.high ? 'high' : au + HAIR >= s.medium ? 'medium' : 'low');

// ---------- targets ----------

/** From `min` up to, but without, `end`. No end = open. */
export interface Range { min: number; end?: number }
export function rangeOf(r: LoadRange, s: LoadSteps): Range {
  if (!('level' in r)) return { min: r.min, ...(r.max !== undefined && { end: r.max + 1 }) };
  const from = { low: 1, medium: s.medium, high: s.high, veryHigh: s.veryHigh }[r.level];
  const end = { low: s.medium, medium: s.high, high: s.veryHigh, veryHigh: undefined }[r.level];
  return { min: from, ...(end !== undefined && { end }) };
}
const follow = (r: LoadRange, s: LoadSteps): Range => {
  const x = rangeOf(r, s);
  const end = x.end === undefined ? undefined : 'level' in r ? Math.round(x.end * MONTH) : Math.round((x.end - 1) * MONTH) + 1;
  return { min: 'level' in r && r.level === 'low' ? 1 : Math.round(x.min * MONTH), ...(end !== undefined && { end }) };
};
export const hasTargets = (x: LoadTargets | undefined) => !!x && (!!x.week || !!x.month || Object.values(x.days ?? {}).some(Boolean) || Object.keys(x.weekdays ?? {}).length > 0);

/** What held on a day: the last change that was made before its week, or its month, was over. */
const at = <T>(list: Dated<T>[] | undefined, end: string): T | undefined => list?.filter((x) => x.from <= end).sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.v;
export const weekStartOf = (d: string, first: 0 | 6 = 0) => plusDays(d, -((weekdayOf(d) - first + 7) % 7));
const monthEnd = (d: string) => `${d.slice(0, 7)}-31`;

/** Keeps every version an earlier week or month still uses; one replaced within the same week and month was never used. */
export function withChange<T>(list: Dated<T>[] | undefined, today: string, v: T, first: 0 | 6 = 0): Dated<T>[] {
  const week = weekStartOf(today, first);
  return [...(list ?? []).filter((x) => x.from < today && !(x.from >= week && x.from.slice(0, 7) === today.slice(0, 7))), { from: today, v }];
}

export interface LevelsAt {
  /** The thresholds of the week this day is in. */
  scale: (date: string) => Scale;
  monthScale: (date: string) => Scale;
  /** Seconds of training elsewhere that count, when its minutes were not set. */
  productive: (date: string, seconds: number) => number;
  targets: (date: string) => LoadTargets;
  day: (date: string) => Range | 'rest' | undefined;
  week: (date: string) => Range | undefined;
  month: (date: string) => Range | undefined;
}
export function levelsAt(p: Pick<PlannerSettings, 'load' | 'weekStart'> | undefined): LevelsAt {
  const s: LoadSettings = p?.load ?? {};
  const first = p?.weekStart ?? 0;
  const weeks = new Map<string, { scale: Scale; targets: LoadTargets }>();
  const of = (date: string) => {
    const w = weekStartOf(date, first);
    let x = weeks.get(w);
    if (!x) weeks.set(w, (x = { scale: scaleOf(at(s.scales, plusDays(w, 6))), targets: s.weeks?.[w] ?? at(s.targets, plusDays(w, 6)) ?? {} }));
    return x;
  };
  const monthScale = (date: string) => scaleOf(at(s.scales, monthEnd(date)));
  return {
    scale: (d) => of(d).scale, monthScale, targets: (d) => of(d).targets,
    productive: (d, sec) => { const x = of(d).scale; return (sec * x.productive) / x.whole; },
    day: (d) => { const x = of(d), r = x.targets.weekdays?.[weekdayOf(d)]; return r === undefined || r === 'rest' ? r : rangeOf(r, x.scale.day); },
    week: (d) => { const x = of(d); return x.targets.week && rangeOf(x.targets.week, x.scale.week); },
    // A month follows the week you always want, not the exception of one week.
    month: (d) => { const x = at(s.targets, monthEnd(d)), m = monthScale(d); return !x?.month ? undefined : x.month !== 'follow' ? rangeOf(x.month, m.month) : x.week && follow(x.week, m.week); },
  };
}

// ---------- target against actual ----------

export interface Progress {
  /** Only what was really done. */
  done: Load;
  /** Done, and what is still planned. */
  expected: Load;
  over: boolean;
  /** Sessions whose load isn't known: not rated, or elsewhere and over without a word about it. */
  missing: number;
}
export function progressOf(items: PlanItem[], from: string, to: string, timeZone: string, today: string, now: number): Progress {
  const done = loadFor(items, from, to, timeZone, 'logged');
  const expected = loadFor(items, from, to, timeZone, 'forecast');
  const over = to < today;
  const silent = over ? items.filter((i) => i.source === 'external' && counts(i) && i.status === 'planned' && i.end !== undefined && i.end <= now && i.date >= from && i.date <= to).length : 0;
  const sum: LoadSum = over ? done : expected;
  return { done, expected, over, missing: sum.n - sum.rated + silent };
}
/** What a level or a result is worked out from: what was done once it is over, until then what is expected. */
export const sumOf = (p: Progress): Load => (p.over ? p.done : p.expected);

export type Verdict = { kind: 'onCourse' | 'on' | 'below' | 'rest' } | { kind: 'shortBy' | 'overBy' | 'above'; by: number } | { kind: 'atLeast'; n: number } | { kind: 'notRest' };
/** How it stands against a target. With something unknown it may be above, but never below. */
export function verdictOf(target: Range | 'rest', p: Progress): Verdict {
  if (target === 'rest') return { kind: sumOf(p).n ? 'notRest' : 'rest' };
  const { au } = sumOf(p);
  if (target.end !== undefined && au + HAIR >= target.end) return { kind: p.over ? 'above' : 'overBy', by: Math.max(1, Math.round(au - (target.end - 1))) };
  if (p.missing) return { kind: 'atLeast', n: p.missing };
  if (au + HAIR < target.min) return p.over ? { kind: 'below' } : { kind: 'shortBy', by: Math.max(1, Math.round(target.min - au)) };
  return { kind: p.over ? 'on' : 'onCourse' };
}

/** Days of each level in a week: `done` when nothing of the day is still to come. */
export function daysPerLevel(l: Load, scale: (date: string) => Scale): Record<LoadLevel, { done: number; planned: number }> {
  const out = Object.fromEntries(LOAD_LEVELS.map((x) => [x, { done: 0, planned: 0 }])) as Record<LoadLevel, { done: number; planned: number }>;
  for (const d of l.days) {
    const level = levelOf(d.au, scale(d.date).day);
    if (level) out[level][d.rows.every((r) => r.logged) ? 'done' : 'planned'] += 1;
  }
  return out;
}
/** The least that all day targets together add up to. */
export const leastOf = (days: LoadTargets['days'], s: LoadSteps) => LOAD_LEVELS.reduce((n, x) => n + (x === 'low' ? 0 : (days?.[x] ?? 0) * s[x]), 0);
