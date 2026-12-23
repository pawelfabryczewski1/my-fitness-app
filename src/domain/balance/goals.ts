// What a balanced mix is for you: a target share of training time for each of the six areas. The starting numbers are
// a plain convention for each goal, not a scientific norm; every one can be changed.
import type { CoachGoal } from '../coach/types';
import type { Settings } from '../types';
import { DIMENSIONS, type Dimension, type TrainingArea } from './taxonomy';

export type Shares = Record<Dimension, number>;
export const sharesOf = (f: (d: Dimension) => number): Shares => Object.fromEntries(DIMENSIONS.map((d) => [d, f(d)])) as Shares;
export const noShares = () => sharesOf(() => 0);

/** Points out of 100, in the order of DIMENSIONS, and the kinds of training inside them that matter most. */
const GOAL_MIX = {
  athleticism: { mix: [30, 15, 15, 10, 10, 20], areas: ['functionalStrength', 'acceleration', 'agility'] },
  strength: { mix: [50, 15, 5, 10, 10, 10], areas: ['maxStrength', 'lowerStrength', 'upperStrength'] },
  explosive: { mix: [35, 10, 30, 10, 5, 10], areas: ['acceleration', 'lowerStrength', 'maxSpeed'] },
  agility: { mix: [20, 10, 35, 15, 5, 15], areas: ['fastFeet', 'agility', 'changeOfDirection'] },
  goalkeeper: { mix: [25, 15, 25, 15, 10, 10], areas: ['reaction', 'changeOfDirection', 'coreStrength', 'dynamicBalance'] },
  endurance: { mix: [20, 10, 10, 5, 10, 45], areas: ['aerobic', 'intervals', 'continuous'] },
  hipMobility: { mix: [25, 35, 5, 10, 20, 5], areas: ['hipMobility', 'activeFlexibility'] },
  flexibility: { mix: [20, 25, 5, 10, 35, 5], areas: ['splitsTraining', 'activeFlexibility', 'staticStretch'] },
} as const satisfies Record<string, { mix: readonly number[]; areas: readonly TrainingArea[] }>;
export type BalanceGoal = keyof typeof GOAL_MIX;
export const BALANCE_GOALS = Object.keys(GOAL_MIX) as BalanceGoal[];

export interface BalanceSettings {
  goal?: BalanceGoal;
  goal2?: BalanceGoal;
  /** Areas you like most: they get a little more of the mix. */
  preferred?: Dimension[];
  /** Your own target mix in percent. Missing = worked out from the goals. */
  targets?: Shares;
  /** Suggestions put aside: workout id to the date (YYYY-MM-DD) they may come back. */
  dismissed?: Record<string, string>;
}

const FROM_COACH: Record<CoachGoal, BalanceGoal> = {
  strength: 'strength', muscle: 'strength', fatLoss: 'endurance', endurance: 'endurance', sport: 'athleticism', mobility: 'flexibility', health: 'athleticism',
};

export interface Goals { goal: BalanceGoal; goal2?: BalanceGoal; preferred: Dimension[]; /** Parts of 1. */ targets: Shares; custom: boolean; areas: TrainingArea[] }

const MAIN_PART = 2 / 3;
const LIKED = 5;
const known = (g: BalanceGoal | undefined) => (g && g in GOAL_MIX ? g : undefined);

function normal(points: Shares): Shares | undefined {
  const clean = sharesOf((d) => (Number.isFinite(points[d]) && points[d] > 0 ? points[d] : 0));
  const sum = DIMENSIONS.reduce((n, d) => n + clean[d], 0);
  return sum > 0 ? sharesOf((d) => clean[d] / sum) : undefined;
}

/** The mix the goals suggest: the main goal counts for two thirds when there is a second one. */
export function goalTargets(goal: BalanceGoal, goal2: BalanceGoal | undefined, preferred: Dimension[]): Shares {
  return normal(sharesOf((d) => {
    const at = DIMENSIONS.indexOf(d);
    const base = goal2 && goal2 !== goal ? GOAL_MIX[goal].mix[at] * MAIN_PART + GOAL_MIX[goal2].mix[at] * (1 - MAIN_PART) : GOAL_MIX[goal].mix[at];
    return base + (preferred.includes(d) ? LIKED : 0);
  }))!;
}

/** Your goals as chosen here; until then the main one follows the goal in the coach profile. */
export function goalsOf(s: Pick<Settings, 'balance' | 'coach'>): Goals {
  const b = s.balance ?? {};
  const goal = known(b.goal) ?? FROM_COACH[s.coach?.goal ?? 'health'] ?? 'athleticism';
  const goal2 = known(b.goal2) === goal ? undefined : known(b.goal2);
  const preferred = DIMENSIONS.filter((d) => b.preferred?.includes(d));
  const own = b.targets && normal(b.targets);
  return { goal, goal2, preferred, targets: own ?? goalTargets(goal, goal2, preferred), custom: !!own, areas: [...new Set([...GOAL_MIX[goal].areas, ...(goal2 ? GOAL_MIX[goal2].areas : [])])] };
}

/** Whole percents that add up to exactly 100. */
export function toPercent(s: Shares): Shares {
  const down = sharesOf((d) => Math.floor(s[d] * 100 + 1e-6));
  const left = Math.max(0, Math.min(6, 100 - DIMENSIONS.reduce((n, d) => n + down[d], 0)));
  if (!DIMENSIONS.some((d) => s[d] > 0)) return down;
  const most = [...DIMENSIONS].sort((a, b) => (s[b] * 100 - down[b]) - (s[a] * 100 - down[a])).slice(0, left);
  return sharesOf((d) => down[d] + (most.includes(d) ? 1 : 0));
}

/** One number changed by hand, in percent: the others keep their proportions and make room for it. */
export function shiftTarget(now: Shares, d: Dimension, value: number): Shares {
  const v = Math.max(0, Math.min(100, value));
  const rest = DIMENSIONS.filter((x) => x !== d);
  const sum = rest.reduce((n, x) => n + now[x], 0);
  return toPercent(sharesOf((x) => (x === d ? v : sum ? (now[x] / sum) * (100 - v) : (100 - v) / rest.length) / 100));
}
