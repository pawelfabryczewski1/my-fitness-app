// How training adapts to you: effort, stopped and skipped workouts lead to proposals. Nothing here changes
// a journey: a proposal takes effect only once you accept it, and a declined one needs new signs to come back.
import type { Difficulty, ID, WorkoutSession } from '../../types';
import { isCompleted } from '../../history/stats';
import type { AdaptiveRules, Adjustment, Change, WorkoutStep } from './types';

const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
const WEEK = 7 * 86_400_000;

export type ProposalWhy =
  | { kind: 'easy' | 'hard' | 'skipped' | 'stopped'; n: number }
  | { kind: 'pace'; perWeek: number; weeks: number };
export interface Proposal { change: Change; why: ProposalWhy; /** Level now, or workouts a week now. */ from?: Difficulty | number }

/** One workout is never enough for a harder or easier level, whatever the definition says. */
const MIN_IN_A_ROW = 2;

/** What one workout says about its difficulty. Without a rating a finished workout says nothing. */
export function effortOf(s: WorkoutSession): 'easy' | 'hard' | 'fine' | undefined {
  if (!isCompleted(s)) return 'hard';
  if (s.rpe === undefined) return undefined;
  return s.rpe >= 9 ? 'hard' : s.rpe <= 6 && !s.endedEarly ? 'easy' : 'fine';
}

export const sameTarget = (a: Change, b: Change) => a.kind === b.kind
  && (a.kind === 'pace' || ('challengeId' in b && a.challengeId === b.challengeId)) && (a.kind !== 'swap' || (b.kind === 'swap' && a.stepId === b.stepId));
/** When you last decided about this, either way. */
const decidedAt = (list: Adjustment[], c: Change) => Math.max(0, ...list.filter((x) => sameTarget(x.change, c)).map((x) => x.at));

/** The level you chose or accepted for a challenge; a newer test says more. */
export function chosenLevel(list: Adjustment[], challengeId: ID, since: number): Adjustment & { change: Extract<Change, { kind: 'level' }> } | undefined {
  return list.filter((x): x is Adjustment & { change: Extract<Change, { kind: 'level' }> } => x.accepted && x.change.kind === 'level' && x.change.challengeId === challengeId && x.at >= since).at(-1);
}
/** Workouts replaced for you: the step, and what comes instead. The latest decision counts; without `to` it is back. */
export function swapsOf(list: Adjustment[], challengeId: ID): Map<ID, string> {
  const out = new Map<ID, string>();
  for (const { change: c, accepted } of list) if (accepted && c.kind === 'swap' && c.challengeId === challengeId) { if (c.to) out.set(c.stepId, c.to); else out.delete(c.stepId); }
  return out;
}
/** Workouts a week: what the journey recommends, unless you agreed on another number. */
export const paceOf = (list: Adjustment[] | undefined, recommended: number) =>
  (list ?? []).flatMap((x) => (x.accepted && x.change.kind === 'pace' ? [x.change.perWeek] : [])).at(-1) ?? recommended;

export function proposeLevel(challengeId: ID, level: Difficulty, levels: Difficulty[], log: WorkoutSession[], since: number, list: Adjustment[], rules: AdaptiveRules): Proposal | undefined {
  const change = (to: Difficulty): Change => ({ kind: 'level', challengeId, level: to });
  const from = Math.max(since, decidedAt(list, change(level)));
  const signs = log.filter((s) => s.endedAt > from).flatMap((s) => effortOf(s) ?? []);
  const last = signs.at(-1);
  if (last !== 'easy' && last !== 'hard') return undefined;
  const n = signs.length - 1 - signs.findLastIndex((x) => x !== last);
  if (n < Math.max(MIN_IN_A_ROW, last === 'easy' ? rules.easyToLevelUp : rules.hardToEase)) return undefined;
  const at = RANKS.indexOf(level);
  // One step at a time, and only to a level this challenge has workouts for.
  const to = RANKS[at + (last === 'easy' ? 1 : -1)];
  return to && levels.some((x) => (last === 'easy' ? RANKS.indexOf(x) > at : RANKS.indexOf(x) < at)) ? { change: change(to), why: { kind: last, n }, from: level } : undefined;
}

export interface StepSigns { def: WorkoutStep; /** What could come instead, best first. */ options: string[]; lastDone: number; skips: number[]; stops: number[] }
/** A workout you keep skipping or stopping: offer another one. */
export function proposeSwap(challengeId: ID, steps: StepSigns[], list: Adjustment[], rules: AdaptiveRules): Proposal | undefined {
  for (const s of steps) {
    if (!s.options.length) continue;
    const change: Change = { kind: 'swap', challengeId, stepId: s.def.id, to: s.options[0] };
    const from = Math.max(s.lastDone, decidedAt(list, change));
    const need = Math.max(MIN_IN_A_ROW, rules.skipsToSwap);
    const skipped = s.skips.filter((x) => x > from).length;
    const stopped = s.stops.filter((x) => x > from).length;
    if (skipped >= need || stopped >= need) return { change, why: skipped >= need ? { kind: 'skipped', n: skipped } : { kind: 'stopped', n: stopped } };
  }
  return undefined;
}

const PACE_WEEKS = 3;
/** Fewer or more workouts a week, after three whole weeks that all point the same way. */
export function proposePace(done: number[], startedAt: number, recommended: number, list: Adjustment[], now: number): Proposal | undefined {
  const pace = paceOf(list, recommended);
  const from = Math.max(startedAt, decidedAt(list, { kind: 'pace', perWeek: pace }));
  if (now - from < PACE_WEEKS * WEEK) return undefined;
  const weeks = Array.from({ length: PACE_WEEKS }, (_, i) => done.filter((at) => at > now - (i + 1) * WEEK && at <= now - i * WEEK).length);
  const avg = weeks.reduce((a, n) => a + n, 0) / PACE_WEEKS;
  // A break is not a pace.
  if (weeks.filter((n) => !n).length > 1) return undefined;
  const to = weeks.every((n) => n < pace) ? Math.max(1, Math.round(avg)) : pace < recommended && weeks.every((n) => n > pace) ? pace + 1 : pace;
  return to === pace ? undefined : { change: { kind: 'pace', perWeek: to }, why: { kind: 'pace', perWeek: Math.round(avg * 10) / 10, weeks: PACE_WEEKS }, from: pace };
}
