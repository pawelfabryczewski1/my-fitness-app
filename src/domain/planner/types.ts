// The planner's own records. Workouts on a day stay `ScheduledWorkout` (domain/types.ts); this adds what is around them:
// training elsewhere, games and busy time, plus saved weeks. Pure TypeScript.
import type { Difficulty, ID, SyncMeta } from '../types';

export const TRAINING_TYPES = ['strength', 'mobility', 'core', 'cardio', 'fullBody', 'recovery', 'power', 'agility', 'balance', 'warmup', 'other'] as const;
/** One kind per workout, for its colour and the mix. All its tags are kept beside it. */
export type TrainingType = (typeof TRAINING_TYPES)[number];

/** A workout as it was when it was planned. */
export interface PlanSnapshot {
  name: string;
  /** The player's own full length, get-ready and closing countdown included. */
  seconds: number;
  /** Some of it is counted in repetitions, so the length is an estimate. */
  approx?: boolean;
  type: TrainingType;
  level?: Difficulty;
  tags: string[];
  equipment: string[];
}

export const COMMITMENT_KINDS = ['training', 'game', 'busy'] as const;
/** `training` and `game` count as training time from outside LevelApp, `busy` only keeps the time free. */
export type CommitmentKind = (typeof COMMITMENT_KINDS)[number];

export interface WeeklyRepeat {
  /** 0 = Monday … 6 = Sunday. */
  byDay: number[];
  /** Every n weeks. */
  interval: number;
  /** YYYY-MM-DD, inclusive. */
  until?: string;
  count?: number;
}

/** What one date of a series may have of its own. */
export interface CommitmentFields {
  kind: CommitmentKind;
  title: string;
  sport?: string;
  note?: string;
  /** Local date in `timeZone`. */
  date: string;
  /** HH:mm; missing when it takes whole days. */
  startTime?: string;
  /** HH:mm; at or before the start = the next day. */
  endTime?: string;
  allDay: boolean;
  /** Whole days only: how many. Missing = 1. */
  days?: number;
  /** Minutes kept free before and after, for travel and getting ready. */
  beforeMin: number;
  afterMin: number;
  /** Minutes before the start; missing = no reminder. */
  reminder?: number;
  /** 0–10, how demanding it is expected to be. Of a series: its usual value, which one date can differ from. */
  effort?: number;
  /** Minutes you expect to take part, when that is less than the time kept free. */
  playMin?: number;
}
export type CommitmentException = { cancelled: true } | ({ cancelled?: false } & Partial<CommitmentFields>);

export interface Commitment extends SyncMeta, CommitmentFields {
  timeZone: string;
  /** Missing = one date. The first date is the first matching weekday from `date` on. */
  repeat?: WeeklyRepeat;
  /** By the date the rule gives, which stays its key also after that date was moved. */
  exceptions?: Record<string, CommitmentException>;
  /** What really happened, by the same key. */
  logs?: Record<string, CommitmentLog>;
  /** The series this one was split from by "this and following". */
  splitFrom?: ID;
}
/** What was expected when it started. Later feedback and edits never change it. */
export interface StartPlan { effort?: number; seconds: number }
export interface CommitmentLog { minutes?: number; /** 0–10, how hard it felt. Apart from a workout's level. */ effort?: number; plan?: StartPlan }

/** One date of a commitment, with exact instants. */
export interface Occurrence extends CommitmentFields {
  /** commitment id | key */
  id: string;
  commitmentId: ID;
  key: string;
  timeZone: string;
  start: number;
  end: number;
  /** With the time before and after. */
  blockStart: number;
  blockEnd: number;
  repeats: boolean;
  /** Different from the rest of its series. */
  changed: boolean;
  /** The expected effort is this date's own, not the one of its series. */
  ownEffort: boolean;
  log?: CommitmentLog;
}

/** Hours in which you like to train: on these weekdays, or on one date, which then has only its own hours. */
export interface TrainingWindow { days?: number[]; date?: string; from: string; to: string }

export interface PlannerSettings {
  /** 0 = Monday (default), 6 = Sunday. */
  weekStart?: 0 | 6;
  windows?: TrainingWindow[];
  /** Weekly targets; none unless you set them. */
  goalMinutes?: number;
  goalWorkouts?: number;
  /** Training elsewhere and games count towards the minutes. */
  goalExternal?: boolean;
  /** Suggested time before and after a new commitment. */
  beforeMin?: number;
  afterMin?: number;
  /** Workout ids kept for later; not on any day, so not in any total. */
  shortlist?: ID[];
  /** The two first steps were done or put aside. */
  started?: boolean;
  /** What a good week looks like; nothing here unless you set it. */
  week?: WeekPrefs;
  /** Weeks with preferences of their own, by their first day. They replace `week` as a whole. */
  weeks?: Record<string, WeekPrefs>;
  /** false = effort is never estimated from your own ratings. */
  personalEffort?: boolean;
}

export interface WeekTarget { type: TrainingType; /** Only this level. */ level?: Difficulty; n: number }
/** Limits and wishes for one week. Every one of them is optional and missing = no limit. */
export interface WeekPrefs {
  /** Most minutes of training, not a goal. */
  budgetMin?: number;
  /** Only LevelApp workouts count towards it; otherwise training elsewhere and games do too. */
  budgetApp?: boolean;
  /** Most important first. */
  targets?: WeekTarget[];
  /** For workouts the planner suggests. */
  level?: Difficulty;
  cap?: number;
  /** Equipment keys; missing = what you have according to the settings. */
  gear?: string[];
  /** Usual start, HH:mm. */
  weekdayStart?: string;
  weekendStart?: string;
  /** Hours to keep free of `matchTypes` before a game; 0 or missing = none. */
  matchHours?: number;
  matchTypes?: TrainingType[];
  /** No LevelApp workouts on the day of a game. */
  matchDayClear?: boolean;
  /** Most effort inside those hours, whatever the kind. */
  matchEffort?: number;
  /** Most effort per weekday, 0 = Monday. */
  dayEffort?: Record<string, number>;
  /** Most hard days in a row. */
  hardRun?: number;
  /** From this effort on a day is hard. Missing = 7. */
  hard?: number;
}

export interface SavedWeekItem { /** 0 = Monday. */ day: number; startTime?: string; workoutId: ID; durationMin: number; name: string }
export interface SavedWeek extends SyncMeta { name: string; items: SavedWeekItem[] }
