// Which of your own workouts would help most now. The facts behind every pick go along with it.
import { diffDays } from '../calendar/time';
import { workoutLevel } from '../circuit/profile';
import { appendExercises, createCircuit } from '../circuit/factory';
import { LEVEL_RANK } from '../coach/rules';
import { dayFit, isCaution, isUsable, type Reason, type SuggestInput } from '../coach/suggest';
import { coachLevel, type CoachProfile } from '../coach/types';
import { fitsMinutes, summarizeCircuit, type CircuitSummary } from '../summary/summary';
import type { Circuit, Difficulty, Exercise } from '../types';
import { classOf, countsForArea, workoutMix, type BalanceStat, type Finding, type Mix, type TrainedRow } from './analysis';
import type { Goals } from './goals';
import { DIMENSIONS, type Dimension, type TrainingArea } from './taxonomy';

export interface Candidate { c: Circuit; mix: Mix; summary: CircuitSummary; level?: Difficulty; minutes: number }

/** Every workout that can be started, with what it trains. */
export const candidatesOf = (circuits: Iterable<Circuit>, exMap: Map<string, Exercise>): Candidate[] => [...circuits].flatMap((c) => {
  const mix = isUsable(c) ? workoutMix(c, exMap) : undefined;
  if (!mix) return [];
  const summary = summarizeCircuit(c, (id) => exMap.get(id));
  return [{ c, mix, summary, level: workoutLevel(c, exMap), minutes: Math.max(1, Math.round(summary.totalSec / 60)) }];
});

/** Workouts for an area on its own page: mainly for it, or with a third of the work in it. */
export const FOR_AREA = 1 / 3;
export const trainsArea = (m: Mix, d: Dimension) => m.main === d || m.share[d] >= FOR_AREA;

/** Made for one moment, such as half-time or a break at the desk: found in the library, never suggested for a training day. */
const MOMENT = /\bgame\b|half-time|kick-off|desk break|after sitting|before training/i;
export const forAMoment = (c: Circuit) => c.tags.some((x) => MOMENT.test(x));

/** Too hard only when you told the coach your level; an unknown level hides nothing. */
export function tooHard(x: Candidate, p: CoachProfile): boolean {
  if (!x.level || (p.monthsTraining === undefined && !p.levelOverride)) return false;
  return LEVEL_RANK[x.level] > LEVEL_RANK[coachLevel(p)];
}
export const canDo = (x: Candidate, available: Set<string>, minutes: number) => x.summary.equipmentKeys.every((k) => available.has(k)) && fitsMinutes(x.summary.totalSec, minutes);

export type Why =
  | { kind: 'finding'; finding: Finding; /** Completed workouts in the period. */ of: number }
  /** Nothing is missing, or there is too little to judge: what your goal asks for most and you did longest ago. */
  | { kind: 'goal'; dimension: Dimension; target: number; /** Days since the last one. */ days?: number };
export interface Pick { x: Candidate; dimension: Dimension; area?: TrainingArea; why: Why; /** Reasons to wait, from yesterday's training and match days. */ hold: Reason[] }

export interface RecommendInput {
  today: string;
  candidates: Candidate[];
  rows: TrainedRow[];
  stat: BalanceStat;
  findings: Finding[];
  goals: Goals;
  profile: CoachProfile;
  available: Set<string>;
  dismissed: Record<string, string>;
  /** What the coach needs to judge today. */
  day: SuggestInput;
}
const MAX = 3;
/** A workout from the last days would not add much. */
const RECENT_DAYS = 2;

export const isDismissed = (dismissed: Record<string, string>, id: string, today: string) => (dismissed[id] ?? '') > today;

/** At most three workouts, one for each area that needs it. Areas without a fitting workout come back in `without`. */
export function recommend(i: RecommendInput): { picks: Pick[]; without: Dimension[] } {
  const wanted: { dimension: Dimension; area?: TrainingArea; why: Why }[] = i.findings.map((f) => ({ dimension: f.dimension, area: f.kind === 'part' ? f.part : undefined, why: { kind: 'finding', finding: f, of: i.stat.workouts } }));
  if (!wanted.length) {
    const days = (d: Dimension) => { const last = i.stat.by[d].last; return last ? diffDays(last, i.today) : undefined; };
    // The more of the mix and the longer ago, the more it is due; something never done is most due.
    const due = (d: Dimension) => i.goals.targets[d] * Math.min(days(d) ?? 30, 30);
    for (const d of [...DIMENSIONS].sort((a, b) => due(b) - due(a)).slice(0, MAX)) if (due(d) > 0) wanted.push({ dimension: d, why: { kind: 'goal', dimension: d, target: i.goals.targets[d], days: days(d) } });
  }
  const fit = dayFit(i.day);
  const lastDone = new Map(i.rows.map((r) => [r.s.circuitId, r.date]));
  const picks: Pick[] = [];
  const without: Dimension[] = [];
  for (const w of wanted) {
    if (picks.length === MAX) break;
    let best: { x: Candidate; score: number; hold: Reason[] } | undefined;
    let any = false;
    for (const x of i.candidates) {
      if (w.area ? !countsForArea(x.mix, w.area) || !trainsArea(x.mix, w.dimension) : !trainsArea(x.mix, w.dimension)) continue;
      if (forAMoment(x.c) || !canDo(x, i.available, i.profile.sessionMinutes) || tooHard(x, i.profile)) continue;
      any = true;
      if (isDismissed(i.dismissed, x.c.id, i.today) || picks.some((p) => p.x.c.id === x.c.id)) continue;
      const ago = lastDone.has(x.c.id) ? diffDays(lastDone.get(x.c.id)!, i.today) : undefined;
      const hold = fit(x.c.id).filter(isCaution);
      const score = (w.area ? x.mix.areas.get(w.area)! : x.mix.share[w.dimension]) * 10
        + i.goals.areas.reduce((n, a) => n + (x.mix.areas.get(a) ?? 0), 0) * 3
        + (x.c.isFavorite ? 1 : 0) - (ago !== undefined && ago <= RECENT_DAYS ? 8 : 0) - (hold.length ? 4 : 0);
      if (!best || score > best.score || (score === best.score && x.c.name.localeCompare(best.x.c.name) < 0)) best = { x, score, hold };
    }
    if (best) picks.push({ x: best.x, dimension: w.dimension, area: w.area, why: w.why, hold: best.hold });
    else if (!any && !without.includes(w.dimension)) without.push(w.dimension);
  }
  return { picks, without };
}

/** A new workout for an area from the library, to look over and change: six exercises you have the equipment for, over as many kinds as possible. */
export function draftFor(name: string, d: Dimension, area: TrainingArea | undefined, library: Iterable<Exercise>, available: Set<string>, p: CoachProfile): Circuit | undefined {
  const top = LEVEL_RANK[coachLevel(p)];
  const pool = [...library].filter((e) => !e.deletedAt && classOf(e).main === d && (!area || classOf(e).primary.includes(area)) && LEVEL_RANK[e.difficulty] <= top && e.equipmentKeys.every((k) => k === 'bodyweight' || available.has(k)))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || LEVEL_RANK[b.difficulty] - LEVEL_RANK[a.difficulty] || a.name.localeCompare(b.name));
  const chosen: Exercise[] = [];
  const used = new Map<string, number>();
  const times = (e: Exercise) => Math.max(...[...classOf(e).primary, ...e.primaryMuscles].map((k) => used.get(k) ?? 0), 0);
  while (chosen.length < 6 && pool.length) {
    const next = pool.reduce((best, e) => (times(e) < times(best) ? e : best));
    pool.splice(pool.indexOf(next), 1);
    chosen.push(next);
    for (const k of [...classOf(next).primary, ...next.primaryMuscles]) used.set(k, (used.get(k) ?? 0) + 1);
  }
  if (chosen.length < 3) return undefined;
  const c = createCircuit(name);
  return appendExercises({ ...c, blocks: c.blocks.map((b) => ({ ...b, rounds: 2, restBetweenRoundsSec: 45 })) }, chosen);
}
