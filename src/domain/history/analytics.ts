// Numbers for the Stats screen, all worked out from finished workouts; nothing is stored or estimated.
// Workouts count when completed (at least half of the sets, as in History and journeys); time counts every session.
import { workoutCategory } from '../circuit/profile';
import { dateIn, diffDays, firstOfMonth, mondayOf, plusDays, plusMonths, weekdayOf } from '../calendar/time';
import { journeyProgress, type JourneyProgress } from '../journey/journey';
import type { Exercise, Journey, WorkoutSession } from '../types';
import { weekStreaks } from './consistency';
import { sessionTally } from './outcome';
import { completed, isCompleted, liveSessions } from './stats';

/** Dates as YYYY-MM-DD, both included. */
export interface DateRange { from: string; to: string }
export const PERIODS = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 } as const;
export type PeriodKey = keyof typeof PERIODS;

export const periodRange = (key: PeriodKey, today: string): DateRange => ({ from: plusDays(today, 1 - PERIODS[key]), to: today });

/** A period typed in by hand: the end can't be in the future, and the start can't be after the end. */
export function customRange(from: string, to: string, today: string): DateRange | undefined {
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && plusDays(d, 0) === d && d >= '2000-01-01';
  if (!ok(from) || !ok(to)) return undefined;
  const end = to > today ? today : to;
  return from <= end ? { from, to: end } : undefined;
}

/** One finished session, with its day in the calendar's time zone. */
export interface LogRow { s: WorkoutSession; date: string; ms: number; done: boolean }

/** Oldest first. */
export const toLog = (all: WorkoutSession[], timeZone: string): LogRow[] =>
  liveSessions(all).reverse().map((s) => ({ s, date: dateIn(s.startedAt, timeZone), ms: s.activeDurationMs, done: isCompleted(s) }));

export const inRange = (log: LogRow[], { from, to }: DateRange) => log.filter((r) => r.date >= from && r.date <= to);

export interface Totals { workouts: number; ms: number; /** Average time of a completed workout. */ averageMs?: number }

export function totalsOf(log: LogRow[]): Totals {
  const done = log.filter((r) => r.done);
  const sum = (list: LogRow[]) => list.reduce((n, r) => n + r.ms, 0);
  return { workouts: done.length, ms: sum(log), averageMs: done.length ? sum(done) / done.length : undefined };
}

// ---------- over time ----------
/** A whole week (Monday start) or month. `running` = it is not over yet. */
export interface Bucket { start: string; workouts: number; ms: number; running: boolean }

/** Whole weeks or months touching the period, never before the first session, so a cut-off week can't look like a weak one. */
export function buckets(log: LogRow[], range: DateRange, unit: 'week' | 'month', today: string): Bucket[] {
  if (!log.length || log[0].date > range.to) return [];
  const startOf = unit === 'week' ? mondayOf : firstOfMonth;
  const next = (d: string) => (unit === 'week' ? plusDays(d, 7) : plusMonths(d, 1));
  const out = new Map<string, Bucket>();
  for (let d = startOf(range.from > log[0].date ? range.from : log[0].date); d <= range.to; d = next(d)) out.set(d, { start: d, workouts: 0, ms: 0, running: next(d) > today });
  for (const r of log) {
    const b = out.get(startOf(r.date));
    if (!b) continue;
    b.ms += r.ms;
    if (r.done) b.workouts++;
  }
  return [...out.values()];
}

/** The part of the period you were already training in: from the first completed workout on. */
function activeSpan(log: LogRow[], range: DateRange): DateRange | undefined {
  const first = log.find((r) => r.done)?.date;
  if (!first || first > range.to) return undefined;
  return { from: first > range.from ? first : range.from, to: range.to };
}

export interface Frequency {
  /** Completed workouts by weekday, Monday first. */
  byWeekday: number[];
  /** Completed workouts a week, once at least a week has passed since the first one. */
  perWeek?: number;
}

export function frequency(log: LogRow[], range: DateRange): Frequency {
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  const done = inRange(log, range).filter((r) => r.done);
  for (const r of done) byWeekday[weekdayOf(r.date)]++;
  const span = activeSpan(log, range);
  const days = span ? diffDays(span.from, span.to) + 1 : 0;
  return { byWeekday, perWeek: days >= 7 ? Math.round((done.length / (days / 7)) * 10) / 10 : undefined };
}

// ---------- what was trained ----------
export interface Share { key: string; count: number }
const ranked = (m: Map<string, number>): Share[] => [...m].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
const add = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

/** Completed workouts by category: the one on the workout's card, worked out from the exercises it had that day. */
export function categoryShares(log: LogRow[], exMap: Map<string, Exercise>): Share[] {
  const m = new Map<string, number>();
  for (const r of log) if (r.done && r.s.circuitSnapshot) { const c = workoutCategory(r.s.circuitSnapshot, exMap); if (c) add(m, c); }
  return ranked(m);
}

export const MUSCLE_AREAS = ['core', 'legs', 'hips', 'back', 'chest', 'shoulders', 'arms'] as const;
export type MuscleArea = (typeof MUSCLE_AREAS)[number];
const AREA_OF: Record<string, MuscleArea> = {
  abs: 'core', obliques: 'core', transverse: 'core', tibialis: 'legs', quads: 'legs', hamstrings: 'legs', calves: 'legs',
  glutes: 'hips', adductors: 'hips', abductors: 'hips', hipFlexors: 'hips',
  upperBack: 'back', lats: 'back', traps: 'back', lowerBack: 'back', chest: 'chest',
  frontDelts: 'shoulders', sideDelts: 'shoulders', rearDelts: 'shoulders', biceps: 'arms', triceps: 'arms', forearms: 'arms',
};

/** Completed sets by the main muscles of their exercise. One set counts once for every area it mainly trains. */
export function muscleShares(log: LogRow[], exMap: Map<string, Exercise>): { areas: Share[]; /** Sets with at least one known area. */ sets: number } {
  const m = new Map<string, number>(MUSCLE_AREAS.map((a) => [a, 0]));
  let sets = 0;
  const count = (exerciseId: string) => {
    const areas = new Set((exMap.get(exerciseId)?.primaryMuscles ?? []).map((x) => AREA_OF[x]).filter(Boolean));
    if (areas.size) sets++;
    for (const a of areas) add(m, a);
  };
  for (const { s } of log) for (const x of completed(s.sets)) {
    const block = s.circuitSnapshot?.blocks?.[x.blockIndex];
    // An AMRAP is logged as one long set of its first exercise, but it trains all of them.
    if (block?.format?.type === 'amrap') block.exercises.forEach((e) => count(e.exerciseId));
    else count(x.exerciseId);
  }
  return { areas: ranked(m), sets };
}

// ---------- journeys ----------
export interface JourneyLine { journey: Journey; progress: JourneyProgress; /** Completed workouts of it in the period. */ inPeriod: number; /** When the last planned workout was done. */ finishedAt?: number }

/** Journeys you train or have trained: active ones first, then by last activity. */
export function journeyLines(journeys: Journey[], sessions: WorkoutSession[], log: LogRow[], liveIds: Set<string>, now: number): JourneyLine[] {
  return journeys
    .map((journey): JourneyLine => {
      const progress = journeyProgress(journey, sessions, now, liveIds);
      return {
        journey, progress, inPeriod: log.filter((r) => r.done && r.s.journeyId === journey.id).length,
        finishedAt: progress.planned ? progress.timeline[progress.planned - 1] : undefined,
      };
    })
    .filter((l) => l.journey.status === 'active' || l.progress.done + l.progress.extra > 0)
    .sort((a, b) => Number(b.journey.status === 'active') - Number(a.journey.status === 'active') || (b.progress.lastActivity ?? 0) - (a.progress.lastActivity ?? 0));
}

// ---------- records ----------
export interface TrainingRecords {
  longest?: { session: WorkoutSession; ms: number };
  mostExercises?: { session: WorkoutSession; count: number };
  /** Monday of the week. */
  bestWeek?: { start: string; workouts: number };
  streak?: { weeks: number; /** Monday of its last week. */ end: string; current: boolean };
}

/** All-time bests from completed workouts. The first one to reach a value keeps it. */
export function trainingRecords(log: LogRow[], { today, isRest }: { today: string; isRest: (date: string) => boolean }): TrainingRecords {
  const done = log.filter((r) => r.done);
  const out: TrainingRecords = {};
  const perWeek = new Map<string, number>();
  for (const { s, ms, date } of done) {
    if (ms > (out.longest?.ms ?? 0)) out.longest = { session: s, ms };
    const count = sessionTally(s).done;
    if (count > (out.mostExercises?.count ?? 0)) out.mostExercises = { session: s, count };
    add(perWeek, mondayOf(date));
  }
  for (const [start, workouts] of perWeek) if (workouts > (out.bestWeek?.workouts ?? 0)) out.bestWeek = { start, workouts };
  const { current, longest, longestEnd } = weekStreaks(done.map((r) => r.date), { today, isRest });
  if (longestEnd) out.streak = { weeks: longest, end: longestEnd, current: current === longest };
  return out;
}

// ---------- comparisons ----------
export interface Comparison {
  now: DateRange;
  before: DateRange;
  current: Totals;
  /** Missing when you had not started training by the start of the earlier period: there is nothing fair to compare with. */
  previous?: Totals;
}

function compare(log: LogRow[], now: DateRange, before: DateRange): Comparison {
  const started = log.length > 0 && log[0].date <= before.from;
  return { now, before, current: totalsOf(inRange(log, now)), previous: started ? totalsOf(inRange(log, before)) : undefined };
}

/** This week so far against the same days of last week. */
export function compareWeek(log: LogRow[], today: string): Comparison {
  const from = mondayOf(today);
  return compare(log, { from, to: today }, { from: plusDays(from, -7), to: plusDays(today, -7) });
}

/** This month so far against the same days of last month (all of it when that month was shorter). */
export function compareMonth(log: LogRow[], today: string): Comparison {
  const from = firstOfMonth(today);
  const prev = plusMonths(today, -1);
  const end = plusDays(from, -1);
  const same = plusDays(prev, diffDays(from, today));
  return compare(log, { from, to: today }, { from: prev, to: same < end ? same : end });
}

/** The chosen period against the same number of days just before it. */
export function comparePeriod(log: LogRow[], range: DateRange): Comparison {
  const days = diffDays(range.from, range.to) + 1;
  return compare(log, range, { from: plusDays(range.from, -days), to: plusDays(range.from, -1) });
}

// ---------- insights ----------
export const MIN_INSIGHT_WORKOUTS = 5;
const MIN_INSIGHT_SETS = 30;
/** Below this share of the sets, an area counts as trained little. */
const LOW_SHARE = 0.05;

export type Insight =
  | { kind: 'category'; names: string[]; count: number; of: number }
  | { kind: 'weekday'; days: number[]; count: number; of: number }
  | { kind: 'workout'; names: string[]; count: number }
  | { kind: 'low'; areas: { area: MuscleArea; sets: number }[]; of: number };

/** The leaders, or none when more than two share the top: then nothing stands out. */
const top = (list: Share[]) => { const best = list.filter((x) => x.count === list[0]?.count); return best.length <= 2 ? best : []; };

/** Plain facts about the period; needs a few workouts, so that one session is not called a pattern. */
export function insights(log: LogRow[], range: DateRange, exMap: Map<string, Exercise>, nameOf: (s: WorkoutSession) => string): Insight[] {
  const rows = inRange(log, range);
  const done = rows.filter((r) => r.done);
  if (done.length < MIN_INSIGHT_WORKOUTS) return [];
  const out: Insight[] = [];

  const categories = categoryShares(done, exMap);
  const category = top(categories);
  if (category.length && category[0].count > 1) out.push({ kind: 'category', names: category.map((c) => c.key), count: category[0].count, of: categories.reduce((n, c) => n + c.count, 0) });

  // How many of the Mondays (Tuesdays…) had a workout, over at least three full weeks.
  const span = activeSpan(log, range)!;
  if (diffDays(span.from, span.to) + 1 >= 21) {
    const trained = new Set(done.map((r) => r.date));
    const days = Array.from({ length: 7 }, (_, day) => ({ day, count: 0, of: 0 }));
    for (let d = span.from; d <= span.to; d = plusDays(d, 1)) { const x = days[weekdayOf(d)]; x.of++; if (trained.has(d)) x.count++; }
    const rate = (x: { count: number; of: number }) => x.count / x.of;
    const best = days.filter((x) => rate(x) === Math.max(...days.map(rate)) && x.count >= 3 && rate(x) >= 1 / 2);
    if (best.length && best.length <= 2 && best.every((x) => x.of === best[0].of)) out.push({ kind: 'weekday', days: best.map((x) => x.day), count: best[0].count, of: best[0].of });
  }

  const perWorkout = new Map<string, number>();
  const latest = new Map(done.map((r) => [r.s.circuitId, r.s]));
  for (const r of done) add(perWorkout, r.s.circuitId);
  const workout = top(ranked(perWorkout));
  if (workout.length && workout[0].count > 1) out.push({ kind: 'workout', names: workout.map((w) => nameOf(latest.get(w.key)!)), count: workout[0].count });

  const { areas, sets } = muscleShares(rows, exMap);
  const low = areas.filter((a) => a.count / sets < LOW_SHARE).reverse().slice(0, 3);
  if (sets >= MIN_INSIGHT_SETS && low.length) out.push({ kind: 'low', areas: low.map((a) => ({ area: a.key as MuscleArea, sets: a.count })), of: sets });
  return out;
}
