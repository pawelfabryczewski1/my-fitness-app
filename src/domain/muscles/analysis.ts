// Numbers behind the muscle map: what a workout trains (from its exercises) and what you trained (from finished
// workouts). Nothing is stored or estimated.
import { diffDays } from '../calendar/time';
import type { DateRange, LogRow } from '../history/analytics';
import { buildTimeline } from '../timeline/buildTimeline';
import type { Circuit, Exercise, SetLog, Side, WorkoutSession } from '../types';
import { isMobility, roleOf, WEIGHT, type MuscleGroupDef, type Role } from './taxonomy';

/** A workout targets a muscle when it is a main muscle in at least this share of its main exercises (two of ten). */
export const TARGET_SHARE = 0.2;

type Work = Pick<SetLog, 'exerciseId' | 'blockIndex' | 'side'>;
type Sided = 'both' | 'left' | 'right';

/** The exercises behind one logged or planned set. An AMRAP is one long set of all its exercises. */
function exercisesOf(x: Work, c: Circuit | undefined): string[] {
  const block = c?.blocks?.[x.blockIndex];
  return block?.format?.type === 'amrap' ? block.exercises.map((e) => e.exerciseId) : [x.exerciseId];
}
/** One side of a left and right exercise is half a set of the pair, but a whole set for that side. */
const setSize = (logged: Side | undefined, want: Sided): number =>
  !logged || logged === 'both' ? 1 : want === 'both' ? 0.5 : logged === want ? 1 : 0;

// ---------- one workout ----------
export interface MuscleShare {
  group: MuscleGroupDef;
  /** Different exercises that train it mainly, or as a helper. */
  primary: number;
  secondary: number;
  primarySets: number;
  secondarySets: number;
  /** Part of all weighted sets, 0..1. */
  share: number;
  targeted: boolean;
}

/** What a workout's main part trains, most first. Warm-up and cool-down are left out unless there is nothing else. */
export function workoutMuscles(c: Circuit, exMap: Map<string, Exercise>, groups: MuscleGroupDef[]): MuscleShare[] {
  const main = c.blocks.filter((b) => b.kind === 'main' && b.exercises.length);
  const plan: Circuit = main.length ? { ...c, blocks: main } : c;
  const ids = new Set(plan.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)).filter((id) => exMap.has(id)));
  const sets = new Map<string, number>();
  for (const p of buildTimeline(plan).phases) {
    if (p.kind !== 'work') continue;
    const x = { exerciseId: p.exerciseId!, blockIndex: p.blockIndex, side: p.side };
    for (const id of exercisesOf(x, plan)) sets.set(id, (sets.get(id) ?? 0) + setSize(p.side, 'both'));
  }
  const rows = groups.map((group) => {
    const r = { group, primary: 0, secondary: 0, primarySets: 0, secondarySets: 0, share: 0, targeted: false };
    for (const id of ids) {
      const role = roleOf(exMap.get(id)!, group);
      if (!role) continue;
      r[role]++;
      r[`${role}Sets`] += sets.get(id) ?? 0;
    }
    r.targeted = r.primary > 0 && r.primary / ids.size >= TARGET_SHARE;
    return r;
  }).filter((r) => r.primary + r.secondary > 0);
  const score = (r: MuscleShare) => r.primarySets * WEIGHT.primary + r.secondarySets * WEIGHT.secondary;
  const all = rows.reduce((n, r) => n + score(r), 0);
  return rows.map((r) => ({ ...r, share: all ? score(r) / all : 0 })).sort((a, b) => b.share - a.share);
}

// ---------- your training ----------
export interface MuscleSession { session: WorkoutSession; date: string; primarySets: number; secondarySets: number }
export interface MuscleStat {
  /** Completed workouts with at least one done set of it, in the period and ever. */
  workouts: number;
  allWorkouts: number;
  /** Date of the last one ever. */
  last?: string;
  perWeek: number;
  primarySets: number;
  secondarySets: number;
  /** Sets logged for one side only. */
  left: number;
  right: number;
  /** In the period, newest first. */
  sessions: MuscleSession[];
}
export interface StatOptions {
  /** Missing = all time. */
  range?: DateRange;
  today: string;
  /** Also count stretches, foam rolling and mobility drills. */
  mobility?: boolean;
  /** Only sets of this side, or of both sides at once. */
  side?: Sided;
}

/** Weeks of the period you were already training in, at least one, so a new start isn't diluted. */
export function weeksOf(log: LogRow[], { range, today }: Pick<StatOptions, 'range' | 'today'>): number {
  const first = log.find((r) => r.done)?.date;
  if (!first) return 1;
  const from = range && range.from > first ? range.from : first;
  return Math.max(1, (diffDays(from, range?.to ?? today) + 1) / 7);
}

export function muscleStats(log: LogRow[], exMap: Map<string, Exercise>, groups: MuscleGroupDef[], o: StatOptions): Map<string, MuscleStat> {
  const out = new Map(groups.map((g) => [g.key, { workouts: 0, allWorkouts: 0, perWeek: 0, primarySets: 0, secondarySets: 0, left: 0, right: 0, sessions: [] } as MuscleStat]));
  const roles = new Map<string, [MuscleGroupDef, Role][]>();
  const rolesOf = (id: string) => {
    let r = roles.get(id);
    if (!r) {
      const e = exMap.get(id);
      r = e && (o.mobility || !isMobility(e)) ? groups.flatMap((g) => { const role = roleOf(e, g); return role ? [[g, role] as [MuscleGroupDef, Role]] : []; }) : [];
      roles.set(id, r);
    }
    return r;
  };
  for (const { s, date, done } of log) {
    if (!done) continue;
    const inPeriod = !o.range || (date >= o.range.from && date <= o.range.to);
    const here = new Map<string, MuscleSession>();
    for (const x of s.sets) {
      if (x.status !== 'completed') continue;
      for (const id of exercisesOf(x, s.circuitSnapshot)) for (const [g, role] of rolesOf(id)) {
        const n = setSize(x.side, g.sided ? o.side ?? 'both' : 'both');
        if (!n) continue;
        const row = here.get(g.key) ?? { session: s, date, primarySets: 0, secondarySets: 0 };
        row[`${role}Sets`] += n;
        here.set(g.key, row);
        if (inPeriod && (x.side === 'left' || x.side === 'right')) out.get(g.key)![x.side]++;
      }
    }
    for (const [key, row] of here) {
      const m = out.get(key)!;
      m.allWorkouts++;
      if (!m.last || date > m.last) m.last = date;
      if (!inPeriod) continue;
      m.workouts++;
      m.primarySets += row.primarySets;
      m.secondarySets += row.secondarySets;
      m.sessions.unshift(row);
    }
  }
  const weeks = weeksOf(log, o);
  for (const m of out.values()) m.perWeek = m.workouts / weeks;
  return out;
}

// ---------- colours ----------
export type HeatMode = 'frequency' | 'primary' | 'secondary';
export type HeatLevel = 0 | 1 | 2 | 3;

/** Frequency has fixed steps (under 1, 1 to 2, 2 or more workouts a week); sets are compared with your most trained muscle. */
export function heatLevels(stats: Map<string, MuscleStat>, mode: HeatMode): Map<string, HeatLevel> {
  const value = (m: MuscleStat) => (mode === 'frequency' ? m.perWeek : mode === 'primary' ? m.primarySets : m.secondarySets);
  const top = Math.max(...[...stats.values()].map(value), 0);
  const level = (v: number): HeatLevel => {
    if (v <= 0) return 0;
    if (mode === 'frequency') return v < 1 ? 1 : v < 2 ? 2 : 3;
    return v <= top / 3 ? 1 : v <= (top * 2) / 3 ? 2 : 3;
  };
  return new Map([...stats].map(([key, m]) => [key, level(value(m))]));
}

export const MIN_COMPARE_WORKOUTS = 3;
export const weightedSets = (m: MuscleStat) => m.primarySets * WEIGHT.primary + m.secondarySets * WEIGHT.secondary;

/**
 * Muscles with no sets, or under a quarter of the sets your middle muscle got, least first. Nothing until there are
 * a few workouts in the period, because one session trains only part of the body.
 */
export function trainedLeast(stats: Map<string, MuscleStat>, groups: MuscleGroupDef[], workouts: number): MuscleGroupDef[] {
  if (workouts < MIN_COMPARE_WORKOUTS) return [];
  const sets = (g: MuscleGroupDef) => weightedSets(stats.get(g.key)!);
  const list = groups.filter((g) => g.region !== 'other').sort((a, b) => sets(a) - sets(b));
  const middle = sets(list[Math.floor(list.length / 2)]);
  return list.filter((g) => sets(g) === 0 || sets(g) < middle / 4);
}
