// How demanding a session is expected to feel (0–10) and the training load it adds: effort × minutes, in AU.
// Deterministic and versioned. An unknown effort stays unknown; it is never treated as easy.
import type { Circuit, ID, WorkoutSession } from '../types';
import { buildTimeline } from '../timeline/buildTimeline';
import { SEC_PER_REP } from '../summary/summary';
import type { Commitment } from './types';

/** Raise when the rules below change. */
export const EFFORT_RULES_VERSION = 1;
/** Product heuristics, not science: see docs/PLANNER.md. */
export const EFFORT_RULES = { coverage: 0.8, historyMin: 3, historyTake: 5, lengthWindow: 0.2, hard: 7 } as const;

/** Station scores by exercise id. `reviewed` ones win; the rest are first proposals shown as provisional. */
export interface EffortRatings { provisional: ReadonlyMap<ID, number>; reviewed: ReadonlyMap<ID, number>; /** Whole workouts, by id. */ workouts?: ReadonlyMap<ID, number> }

/** set = for this one, series = the usual value of a series. */
export type EffortSource = 'set' | 'series' | 'history' | 'curated' | 'stations' | 'none';
export interface EffortEstimate {
  /** Whole number 0–10; missing = not known. */
  value?: number;
  source: EffortSource;
  /** From scores nobody has reviewed yet. */
  provisional?: boolean;
  /** Share of the active time with a score, 0–1. */
  coverage?: number;
  /** Rated sessions behind it. */
  count?: number;
}
export const NO_EFFORT: EffortEstimate = { source: 'none' };

export const isEffort = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 10;

export type Band = 'veryLight' | 'light' | 'moderate' | 'hard' | 'veryHard';
export const bandOf = (n: number): Band => (n <= 2 ? 'veryLight' : n <= 4 ? 'light' : n <= 6 ? 'moderate' : n <= 8 ? 'hard' : 'veryHard');

/** Arbitrary units: effort × minutes of the session. Rounded only where it is shown. */
export const loadOf = (effort: number, seconds: number) => (effort * seconds) / 60;

/** What makes two workouts the same one: its stations, amounts and rounds, not its name or note. */
export function revisionOf(c: Pick<Circuit, 'blocks'>): string {
  return c.blocks.map((b) => [b.rounds, b.format ? JSON.stringify(b.format) : '', b.restBetweenExercisesSec, b.restBetweenRoundsSec, ...b.exercises.map((x) => `${x.exerciseId}:${x.mode}:${x.durationSec ?? x.reps ?? 0}${x.splitSides ? 's' : ''}`)].join('|')).join('/');
}

/**
 * Seconds of work per exercise, every round counted, as the player runs it. Where a workout sets the change of sides itself,
 * it is part of a station of fixed length (40 s: 18 left, 4 to change, 18 right) and counts with it; the usual pause is a break.
 */
export function activeSeconds(c: Circuit): Map<ID, number> {
  const out = new Map<ID, number>();
  const add = (id: ID, sec: number) => out.set(id, (out.get(id) ?? 0) + sec);
  const fixed = new Set(c.blocks.flatMap((b) => b.exercises.filter((x) => x.switchSec !== undefined).map((x) => x.id)));
  for (const p of buildTimeline(c).phases) {
    if (!p.exerciseId) continue;
    if (p.kind === 'sideSwitch' && fixed.has(p.circuitExerciseId!)) { add(p.exerciseId, (p.durationMs ?? 0) / 1000); continue; }
    if (p.kind !== 'work') continue;
    const sec = p.durationMs !== null ? p.durationMs / 1000 : (p.targetReps ?? 0) * SEC_PER_REP;
    const block = c.blocks[p.blockIndex];
    // One long phase for the whole list: shared out by what each round asks for.
    if (p.style === 'amrap' && block) {
      const parts = block.exercises.map((x) => [x.exerciseId, x.mode === 'time' ? (x.durationSec ?? 0) : (x.reps ?? 0) * SEC_PER_REP] as const);
      const all = parts.reduce((s, [, n]) => s + n, 0);
      for (const [id, n] of parts) add(id, all ? (sec * n) / all : sec / parts.length);
    } else add(p.exerciseId, sec);
  }
  return out;
}

const plain = (id: ID) => id.replace(/^ex_/, '');

/** A reviewed score for the whole workout, else its stations weighted by their active time. */
export function catalogueEffort(c: Circuit, r: EffortRatings): EffortEstimate {
  const whole = r.workouts?.get(c.id);
  if (isEffort(whole)) return { value: whole, source: 'curated', coverage: 1 };
  let all = 0, known = 0, sum = 0, unreviewed = false;
  for (const [id, sec] of activeSeconds(c)) {
    all += sec;
    const key = plain(id);
    const reviewed = r.reviewed.get(key);
    const score = reviewed ?? r.provisional.get(key);
    if (!isEffort(score)) continue;
    known += sec;
    sum += score * sec;
    unreviewed ||= reviewed === undefined;
  }
  const coverage = all ? known / all : 0;
  if (!known || coverage < EFFORT_RULES.coverage) return { source: 'none', coverage };
  return { value: Math.round(sum / known), source: 'stations', coverage, ...(unreviewed && { provisional: true }) };
}

/** One rated session of yours, comparable by what was done and how long it took. */
export interface RatedSession { key: string; seconds: number; effort: number; at: number }

/** The middle of your latest five like this one, once there are three. */
export function historyEffort(key: string, seconds: number, log: RatedSession[]): EffortEstimate | undefined {
  const w = EFFORT_RULES.lengthWindow;
  const like = log.filter((x) => x.key === key && isEffort(x.effort) && x.seconds >= seconds * (1 - w) && x.seconds <= seconds * (1 + w)).sort((a, b) => b.at - a.at).slice(0, EFFORT_RULES.historyTake);
  if (like.length < EFFORT_RULES.historyMin) return undefined;
  const v = like.map((x) => x.effort).sort((a, b) => a - b);
  const mid = v.length >> 1;
  return { value: Math.round(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2), source: 'history', count: like.length };
}

const revisions = new WeakMap<object, string>();
const keyOf = (c: Circuit) => { let r = revisions.get(c); if (r === undefined) revisions.set(c, (r = revisionOf(c))); return `w:${c.id}:${r}`; };

/** Finished, rated sessions of a workout. One that was stopped early is not comparable. */
export const ratedSessions = (sessions: WorkoutSession[]): RatedSession[] =>
  sessions.flatMap((s) => (isEffort(s.rpe) && !s.endedEarly && !s.deletedAt && s.circuitSnapshot?.blocks
    ? [{ key: keyOf({ ...s.circuitSnapshot, id: s.circuitId }), seconds: s.activeDurationMs / 1000, effort: s.rpe, at: s.startedAt }] : []));

/** A series keeps its history when it was split by a change from one date on. */
function rootOf(c: Commitment, all: Map<ID, Commitment>): ID {
  const seen = new Set<ID>();
  let at = c;
  while (at.splitFrom && !seen.has(at.id)) { seen.add(at.id); const up = all.get(at.splitFrom); if (!up) return at.splitFrom; at = up; }
  return at.id;
}

/** Everything the estimates need, worked out once per state of the plan. */
export interface EffortBase { ratings: EffortRatings; log: Map<string, RatedSession[]>; series: Map<ID, string> }
export function effortBase(ratings: EffortRatings, sessions: WorkoutSession[], commitments: Commitment[], personal = true): EffortBase {
  const byId = new Map(commitments.map((c) => [c.id, c]));
  const series = new Map(commitments.map((c) => [c.id, `c:${rootOf(c, byId)}`]));
  const log = new Map<string, RatedSession[]>();
  if (personal) {
    const logged = commitments.flatMap((c) => (c.deletedAt ? [] : Object.entries(c.logs ?? {}).flatMap(([key, l]) => (isEffort(l.effort) && l.minutes ? [{ key: series.get(c.id)!, seconds: l.minutes * 60, effort: l.effort, at: Date.parse(key) }] : []))));
    for (const r of [...ratedSessions(sessions), ...logged]) { const list = log.get(r.key); if (list) list.push(r); else log.set(r.key, [r]); }
  }
  return { ratings, log, series };
}

const catalogue = new WeakMap<EffortRatings, WeakMap<Circuit, EffortEstimate>>();
/** Your own ratings of this very workout first, then the catalogue. */
export function workoutEffort(c: Circuit, seconds: number, b: EffortBase): EffortEstimate {
  const own = b.log.size ? historyEffort(keyOf(c), seconds, b.log.get(keyOf(c)) ?? []) : undefined;
  if (own) return own;
  let of = catalogue.get(b.ratings);
  if (!of) catalogue.set(b.ratings, (of = new WeakMap()));
  let e = of.get(c);
  if (!e) of.set(c, (e = catalogueEffort(c, b.ratings)));
  return e;
}
/** Training elsewhere: never guessed from its name or from the time it takes. */
export const seriesEffort = (commitmentId: ID, seconds: number, b: EffortBase): EffortEstimate => {
  const key = b.series.get(commitmentId);
  return (key && historyEffort(key, seconds, b.log.get(key) ?? [])) || NO_EFFORT;
};
