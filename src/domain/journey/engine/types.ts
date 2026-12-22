// Guided journeys: what a journey is (shared, the same for everyone) and what belongs to one person.
// Journey → challenges → progression rules → workouts → exercises.
import type { Difficulty, ID, JourneyColor, JourneyGoal, SyncMeta } from '../../types';

export type ProgressionMode = 'sequential' | 'milestone' | 'adaptive';
export type Area = 'strength' | 'power' | 'speed' | 'agility' | 'mobility' | 'flexibility' | 'stability' | 'endurance' | 'balance' | 'coordination' | 'core';
export type MeasureKind = 'reps' | 'time' | 'distance' | 'weight' | 'height' | 'flexibility' | 'angle' | 'score' | 'skill';

/** A workout by id, or 'tpl:<key>' for a ready-made one, so a definition works on every phone. */
export type WorkoutRef = string;

/** Something you can measure yourself. A skill is 1 (can do it) or 0. */
export interface TestDef {
  id: ID;
  name: string;
  kind: MeasureKind;
  unit: string;
  /** How to do it, so results can be compared. */
  how: string;
  lowerIsBetter?: boolean;
  /** For adaptive progression: which area it says something about, and where the levels start. */
  area?: Area;
  levels?: { intermediate: number; advanced: number };
  /** The exercise it measures: a logged set of it can stand in for a first result. */
  exerciseId?: ID;
}

/** One building block for every rule: milestones, unlocking and completing all use lists of these (all must hold). */
export type Condition =
  | { type: 'test'; testId: ID; target: number }
  | { type: 'workouts'; count: number }
  | { type: 'level'; area: Area; level: Difficulty }
  | { type: 'steps'; count: number }
  | { type: 'milestones'; count: number }
  /** Tests with a better result than your first one. */
  | { type: 'improved'; count: number }
  | { type: 'challenge'; challengeId: ID };

export interface WorkoutStep {
  id: ID;
  workout: WorkoutRef;
  /** What it is called in this journey, e.g. "Introduction". Missing = the workout's own name. */
  name?: string;
  /** What it is for at this point of the journey. */
  goal?: string;
  optional?: boolean;
  /** Adaptive challenges: who it is for. Missing = everyone. */
  level?: Difficulty;
  /** Target challenges: an easier workout, suggested only when a target doesn't come closer. */
  foundation?: boolean;
  /** Workouts that count just as well. */
  alternatives?: WorkoutRef[];
}

export interface MilestoneDef {
  id: ID;
  name: string;
  description?: string;
  difficulty?: Difficulty;
  /** All must hold. */
  conditions: Condition[];
  /** Workouts of its challenge that suit it best (step ids). Missing = all of them. */
  steps?: ID[];
}

/** One of several ways to do the same challenge. */
export interface TrackDef {
  id: ID;
  name: string;
  description: string;
  /** What it develops; your tests of these decide which way is recommended. */
  areas: Area[];
  /** Its workouts (step ids of the challenge). */
  steps: ID[];
}

export interface ChallengeDef {
  id: ID;
  name: string;
  description: string;
  mode: ProgressionMode;
  steps: WorkoutStep[];
  milestones: MilestoneDef[];
  /** Different ways through this challenge. You pick one and can change it; every workout keeps counting. */
  tracks?: TrackDef[];
  /** Adaptive paths choose challenges by area and level. */
  area?: Area;
  level?: Difficulty;
  /** Always the end of an adaptive path. */
  finale?: boolean;
  /** Challenges to finish first. Missing = the one before it; empty = open from the start. */
  requires?: ID[];
  /** Extra conditions on top of `requires` and of what the mode asks for. */
  unlock?: Condition[];
  complete?: Condition[];
  /** Sequential: how many of the mandatory workouts are enough (missing = all). Adaptive: workouts needed. */
  minWorkouts?: number;
  /** Workouts or milestones may be done in any order. */
  anyOrder?: boolean;
}

export interface AdaptiveRules {
  /** Challenges in a row for your weakest area. */
  weakestGets: number;
  /** Areas on one path, the finale not counted. */
  maxAreas: number;
  /** Ask for new tests after this many weeks. */
  reassessWeeks: number;
  /** Easy workouts in a row before a harder level is proposed. */
  easyToLevelUp: number;
  /** Very hard or stopped workouts in a row before an easier level is proposed. */
  hardToEase: number;
  /** Times a workout is skipped or stopped before another one is proposed. */
  skipsToSwap: number;
}
export const DEFAULT_ADAPTIVE: AdaptiveRules = { weakestGets: 2, maxAreas: 3, reassessWeeks: 4, easyToLevelUp: 2, hardToEase: 2, skipsToSwap: 2 };

export type Publication = 'draft' | 'published' | 'archived';

export interface JourneyDefinition extends SyncMeta {
  name: string;
  description: string;
  category: JourneyGoal;
  difficulty?: Difficulty;
  icon: string;
  color: JourneyColor;
  /** An uploaded picture, or the illustration of an exercise. */
  cover?: { assetId?: ID; exerciseId?: ID };
  weeks: number;
  perWeek: number;
  outcomes: string[];
  publication: Publication;
  /** 'fixed': challenges in their order. 'adaptive': a path is suggested from your tests. */
  path: 'fixed' | 'adaptive';
  adaptive?: Partial<AdaptiveRules>;
  tests: TestDef[];
  challenges: ChallengeDef[];
}

// ---------- yours ----------

/** Where a result comes from: typed in, measured by the app's own timer, or logged in a workout. */
export type ResultSource = 'self' | 'timer' | 'workout';
/** One result of a test. Results are only added, never overwritten. */
export interface Assessment extends SyncMeta {
  journeyId: ID;
  testId: ID;
  value: number;
  at: number;
  note?: string;
  /** Missing = typed in. */
  source?: ResultSource;
  /** A photo or video of it, kept with your media on this phone. */
  mediaId?: ID;
}

export interface JourneyPath {
  ids: ID[];
  /** When you last chose; only newer tests lead to a new suggestion. */
  at: number;
}

/** The way you picked through a challenge. */
export interface TrackChoice { id: ID; at: number }

export type Change =
  | { kind: 'level'; challengeId: ID; level: Difficulty }
  /** Another workout instead of a step; without `to` the step is back. */
  | { kind: 'swap'; challengeId: ID; stepId: ID; to?: WorkoutRef }
  | { kind: 'pace'; perWeek: number };
/** Your answer to a proposal, or a change you made yourself. Kept as a list, so you can see what changed and when. */
export interface Adjustment { id: ID; at: number; change: Change; accepted: boolean; by: 'you' | 'coach' }

/** What else on this phone matters for recommendations. */
export interface RunContext {
  /** Per workout: days it was planned in this journey but skipped or missed. */
  skips: Map<ID, number[]>;
  /** Workouts that need equipment you unticked in Settings. */
  lacking: Set<ID>;
  favourites: Set<ID>;
}

export interface JourneyRun {
  def: JourneyDefinition;
  tests: Assessment[];
  /** Which workout on this phone a reference stands for. */
  circuits: Map<WorkoutRef, ID>;
  context?: RunContext;
}
