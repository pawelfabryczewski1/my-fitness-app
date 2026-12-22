// Guided journeys: what a journey is (shared, the same for everyone) and what belongs to one person.
// Journey → challenges → progression rules → workouts → exercises.
import type { Difficulty, ID, JourneyColor, JourneyGoal, SyncMeta } from '../../types';

export type ProgressionMode = 'sequential' | 'milestone' | 'adaptive';
export type Area = 'strength' | 'power' | 'speed' | 'agility' | 'mobility' | 'flexibility' | 'stability' | 'endurance';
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
}

/** One building block for every rule: milestones, unlocking and completing all use lists of these (all must hold). */
export type Condition =
  | { type: 'test'; testId: ID; target: number }
  | { type: 'workouts'; count: number }
  | { type: 'level'; area: Area; level: Difficulty }
  | { type: 'steps'; count: number }
  | { type: 'milestones'; count: number }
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
  /** Workouts that count just as well. */
  alternatives?: WorkoutRef[];
}

export interface MilestoneDef { id: ID; name: string; conditions: Condition[] }

export interface ChallengeDef {
  id: ID;
  name: string;
  description: string;
  mode: ProgressionMode;
  steps: WorkoutStep[];
  milestones: MilestoneDef[];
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
  /** Easy workouts in a row before a harder one is suggested. */
  easyToLevelUp: number;
}
export const DEFAULT_ADAPTIVE: AdaptiveRules = { weakestGets: 2, maxAreas: 3, reassessWeeks: 4, easyToLevelUp: 2 };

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

/** One result of a test. Results are only added, never overwritten. */
export interface Assessment extends SyncMeta { journeyId: ID; testId: ID; value: number; at: number; note?: string }

export interface JourneyPath {
  ids: ID[];
  /** When you last chose; only newer tests lead to a new suggestion. */
  at: number;
}

export interface JourneyRun {
  def: JourneyDefinition;
  tests: Assessment[];
  /** Which workout on this phone a reference stands for. */
  circuits: Map<WorkoutRef, ID>;
}
