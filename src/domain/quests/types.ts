import type { Dimension } from '../balance/taxonomy';
import type { ID, JourneyColor, JourneyGoal, SyncMeta } from '../types';
import type { FamilyKey } from './families';

export const MEASURES = ['reps', 'time', 'workouts', 'minutes', 'days', 'streak', 'sets', 'weight'] as const;
export type MeasureKind = (typeof MEASURES)[number];

/** What is counted. Targets are in reps, seconds (time), workouts, minutes, days, weeks (streak), sets or kg. */
export interface Measure {
  kind: MeasureKind;
  /** reps, time, sets and weight: whole families, plus or minus single exercises. */
  families?: FamilyKey[];
  add?: ID[];
  remove?: ID[];
  /** workouts and minutes: only training in these areas, worked out as on the Balance page. */
  areas?: Dimension[];
}

/** What a challenge (one target, a time limit) or quest (levels, no deadline) asks for. Your progress is never in here. */
export interface QuestDef extends SyncMeta {
  kind: 'challenge' | 'quest';
  name: string;
  description?: string;
  icon: string;
  color: JourneyColor;
  /** Gives the colour when none is picked, as in journeys. */
  goal: JourneyGoal;
  measure: Measure;
  /** Rising targets; a challenge has one. */
  levels: number[];
  /** Length of a challenge in days. */
  days?: number;
  /** The ready-made one it was made from. */
  basedOn?: ID;
}

/** You taking part. Progress is always worked out from History and what you added by hand, never kept here. */
export interface Quest extends SyncMeta {
  defId: ID;
  startDate: string;
  /** Last day that counts. */
  endDate?: string;
  /** Earlier workouts you chose to include count from this day. */
  countFrom?: string;
  /** Nothing done in between counts; without `to` it is paused now. */
  pauses?: { from: number; to?: number }[];
}

/** Something you did without the app's player, added by hand. Counts for challenges and quests only. */
export interface Activity extends SyncMeta {
  date: string;
  /** One exercise, with what you know of it. */
  exerciseId?: ID;
  reps?: number;
  sec?: number;
  sets?: number;
  kg?: number;
  /** Or a whole workout. */
  minutes?: number;
  area?: Dimension;
  note?: string;
}
