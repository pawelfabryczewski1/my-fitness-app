// What you trained, in the six areas. Only completed workouts count (at least half of the sets, as everywhere in the
// app), and only the sets really done. Nothing is stored: every number is worked out from the finished workouts.
import { diffDays, mondayOf, plusDays } from '../calendar/time';
import type { DateRange, LogRow } from '../history/analytics';
import { SEC_PER_REP } from '../summary/summary';
import { buildTimeline } from '../timeline/buildTimeline';
import type { Circuit, Exercise, SetLog, WorkoutSession } from '../types';
import { noShares, sharesOf, type Shares } from './goals';
import { classify, DIMENSIONS, type Classification, type Dimension, type TrainingArea } from './taxonomy';

/** An exercise that also trains other areas gives them this part of its time. */
export const ALSO_PART = 1 / 3;
/** A workout counts as training an area when at least this part of its work goes there. */
export const COUNTS_FROM = 0.2;
/** Below this many completed workouts, a period says too little to judge. */
export const MIN_WORKOUTS = 3;

const cache = new WeakMap<Exercise, Classification>();
export function classOf(e: Exercise): Classification {
  let c = cache.get(e);
  if (!c) cache.set(e, c = classify(e));
  return c;
}

// ---------- one workout ----------
export interface Mix {
  /** Parts of the work, adding up to 1. */
  share: Shares;
  main: Dimension;
  /** Part of the work done in exercises for each kind of training; one exercise can count for several. */
  areas: Map<TrainingArea, number>;
}

/** Time spent in each area for a list of exercises with their seconds. Undefined when none of them is known. */
export function mixOf(work: Iterable<[string, number]>, exMap: Map<string, Exercise>): Mix | undefined {
  const sec = noShares();
  const areas = new Map<TrainingArea, number>();
  let all = 0;
  for (const [id, s] of work) {
    const e = exMap.get(id);
    if (!e || !(s > 0)) continue;
    const c = classOf(e);
    all += s;
    sec[c.main] += c.also.length ? s * (1 - ALSO_PART) : s;
    for (const d of c.also) sec[d] += (s * ALSO_PART) / c.also.length;
    for (const a of c.primary) areas.set(a, (areas.get(a) ?? 0) + s);
    for (const a of c.secondary) areas.set(a, (areas.get(a) ?? 0) + s / 2);
  }
  if (!all) return undefined;
  const share = sharesOf((d) => sec[d] / all);
  for (const [a, s] of areas) areas.set(a, s / all);
  return { share, areas, main: DIMENSIONS.reduce((best, d) => (share[d] > share[best] + 1e-9 ? d : best)) };
}

/** An AMRAP is one long set of all its exercises. */
function spread(out: [string, number][], c: Circuit | undefined, blockIndex: number, exerciseId: string, sec: number) {
  const b = c?.blocks?.[blockIndex];
  if (b?.format?.type === 'amrap' && b.exercises.length) for (const x of b.exercises) out.push([x.exerciseId, sec / b.exercises.length]);
  else out.push([exerciseId, sec]);
}

/** A planned workout, warm-up and cool-down included, because that is training too. */
export function workoutMix(c: Circuit, exMap: Map<string, Exercise>): Mix | undefined {
  const work: [string, number][] = [];
  for (const p of buildTimeline(c).phases) if (p.kind === 'work') spread(work, c, p.blockIndex, p.exerciseId!, p.durationMs ? p.durationMs / 1000 : (p.targetReps ?? 10) * SEC_PER_REP);
  return mixOf(work, exMap);
}

const secOf = (x: SetLog) => (x.actualDurationMs ? x.actualDurationMs / 1000 : (x.reps ?? 10) * SEC_PER_REP);
/** A finished workout, from the sets that were done. */
export function sessionMix(s: WorkoutSession, exMap: Map<string, Exercise>): Mix | undefined {
  const work: [string, number][] = [];
  for (const x of s.sets) if (x.status === 'completed') spread(work, s.circuitSnapshot, x.blockIndex, x.exerciseId, secOf(x));
  return mixOf(work, exMap);
}

// ---------- your training ----------
export interface TrainedRow { s: WorkoutSession; date: string; ms: number; mix: Mix }
/** Completed workouts with their mix, oldest first. */
export const trainedRows = (log: LogRow[], exMap: Map<string, Exercise>): TrainedRow[] =>
  log.flatMap(({ s, date, ms, done }) => { const mix = done ? sessionMix(s, exMap) : undefined; return mix ? [{ s, date, ms, mix }] : []; });

export interface AreaStat {
  /** Training time, breaks included, by its part of each workout. */
  ms: number;
  share: number;
  /** Completed workouts it was a real part of. */
  workouts: number;
  /** Date of the last one ever. */
  last?: string;
}
export interface BalanceStat { workouts: number; ms: number; by: Record<Dimension, AreaStat>; /** Completed workouts with a real part of each kind of training. */ areas: Map<TrainingArea, number> }

export const within = (rows: TrainedRow[], r: DateRange) => rows.filter((x) => x.date >= r.from && x.date <= r.to);
export const countsFor = (m: Mix, d: Dimension) => m.share[d] >= COUNTS_FROM;
/** A kind of training is noticed earlier than a whole area: from a tenth of the work. */
export const countsForArea = (m: Mix, a: TrainingArea) => (m.areas.get(a) ?? 0) >= COUNTS_FROM / 2;

export function balanceStat(rows: TrainedRow[], range: DateRange): BalanceStat {
  const here = within(rows, range);
  const ms = here.reduce((n, r) => n + r.ms, 0);
  const areas = new Map<TrainingArea, number>();
  for (const r of here) for (const a of r.mix.areas.keys()) if (countsForArea(r.mix, a)) areas.set(a, (areas.get(a) ?? 0) + 1);
  const by = Object.fromEntries(DIMENSIONS.map((d): [Dimension, AreaStat] => {
    const own = here.reduce((n, r) => n + r.ms * r.mix.share[d], 0);
    return [d, { ms: own, share: ms ? own / ms : 0, workouts: here.filter((r) => countsFor(r.mix, d)).length, last: rows.findLast((r) => countsFor(r.mix, d))?.date }];
  })) as Record<Dimension, AreaStat>;
  return { workouts: here.length, ms, by, areas };
}
export const shareOf = (s: BalanceStat): Shares => sharesOf((d) => s.by[d].share);

/** How much of the training time falls inside the target mix, 0..1: 1 = exactly the mix you aim for. */
export const overlap = (share: Shares, target: Shares) => DIMENSIONS.reduce((n, d) => n + Math.min(share[d], target[d]), 0);

/** 0 to 100, or nothing while there are too few workouts. It compares time with your target; it says nothing about fitness. */
export const balanceScore = (s: BalanceStat, target: Shares) => (s.workouts < MIN_WORKOUTS || !s.ms ? undefined : Math.round(overlap(shareOf(s), target) * 100));

export interface WeekRow { start: string; ms: Shares; /** Not over yet. */ running: boolean }
/** Time per area in each week (Monday start), from the first workout on, at most `weeks` weeks. */
export function weeklyTimes(rows: TrainedRow[], today: string, weeks = 13): WeekRow[] {
  if (!rows.length) return [];
  const last = mondayOf(today);
  const n = Math.min(weeks, diffDays(mondayOf(rows[0].date), last) / 7 + 1);
  return Array.from({ length: Math.max(0, n) }, (_, i) => {
    const start = plusDays(last, (i + 1 - n) * 7);
    const here = within(rows, { from: start, to: plusDays(start, 6) });
    return { start, ms: sharesOf((d) => here.reduce((sum, r) => sum + r.ms * r.mix.share[d], 0)), running: start === last };
  });
}

// ---------- what stands out ----------
export type StrengthPart = 'lowerStrength' | 'upperStrength' | 'coreStrength';
export type Finding =
  /** Well under your target, and in fewer workouts than your training would suggest. `over`: the area that took its place. */
  | { kind: 'low'; dimension: Dimension; over?: Dimension; workouts: number; share: number; target: number }
  /** One part of the body is nearly missing inside your strength training. */
  | { kind: 'part'; dimension: 'strength'; part: StrengthPart; most: StrengthPart; workouts: number };

const PARTS: StrengthPart[] = ['lowerStrength', 'upperStrength', 'coreStrength'];
/** Under half of the target is far off; anything closer is normal variation. */
const FAR = 0.5;
/** Points an area must be above its target to be named as the one that took the time. */
const CLEARLY_OVER = 0.05;

/**
 * Areas worth a look, furthest from your target first. Less time alone is never enough: it is measured against your own
 * goals, there must be enough workouts to expect the area at all, and it has to be rare in them as well.
 */
export function findings(s: BalanceStat, target: Shares, goalAreas: TrainingArea[] = []): Finding[] {
  if (s.workouts < MIN_WORKOUTS) return [];
  const over = [...DIMENSIONS].sort((a, b) => (s.by[b].share - target[b]) - (s.by[a].share - target[a]))[0];
  const named = s.by[over].share - target[over] > CLEARLY_OVER ? over : undefined;
  const low = DIMENSIONS.filter((d) => {
    const expected = Math.round(s.workouts * target[d]);
    return expected >= 1 && s.by[d].share < target[d] * FAR && s.by[d].workouts <= expected;
  }).sort((a, b) => (target[b] - s.by[b].share) - (target[a] - s.by[a].share))
    .map((d): Finding => ({ kind: 'low', dimension: d, over: named, workouts: s.by[d].workouts, share: s.by[d].share, target: target[d] }));

  // Upper body, lower body and core, once there is enough strength work to compare them.
  const strength = s.by.strength.workouts;
  const count = (p: StrengthPart) => s.areas.get(p) ?? 0;
  const most = [...PARTS].sort((a, b) => count(b) - count(a))[0];
  const parts = strength < MIN_WORKOUTS + 1 || low.some((f) => f.dimension === 'strength') ? [] : PARTS
    .filter((p) => p !== most && count(p) <= count(most) * (goalAreas.length && !goalAreas.some((a) => PARTS.includes(a as StrengthPart)) && p === 'upperStrength' ? 0.1 : 0.25))
    .map((part): Finding => ({ kind: 'part', dimension: 'strength', part, most, workouts: count(part) }));
  return [...low, ...parts];
}

/** The areas that got most time: at least a fifth of it, at most two. */
export const trainedMost = (s: BalanceStat): Dimension[] => (s.workouts ? [...DIMENSIONS].sort((a, b) => s.by[b].ms - s.by[a].ms).filter((d) => s.by[d].share >= COUNTS_FROM).slice(0, 2) : []);

