// All numbers of the planner come from here: the board, the overview, the detailed statistics and before/after of a change.
// Everything is added up in seconds and only rounded when it is shown.
import { diffDays, plusDays, zonedToUtc } from '../calendar/time';
import type { Difficulty } from '../types';
import type { PlanItem } from './plan';
import { TRAINING_TYPES, type TrainingType } from './types';

export interface Part { n: number; sec: number }
export const LEVEL_ROWS = ['beginner', 'intermediate', 'advanced', 'none'] as const;
export type LevelRow = Difficulty | 'none';
export interface DaySum { date: string; app: number; external: number; sec: number; n: number; /** From the start of the period up to and with this day. */ total: number }

export interface PlanStats {
  sec: number;
  n: number;
  app: Part;
  training: Part;
  game: Part;
  /** Training elsewhere and games together. */
  external: Part;
  activeDays: number;
  /** Workouts on a day without a time. */
  unslotted: Part;
  /** From sessions that began before the period and reach into it. */
  carriedSec: number;
  approx: boolean;
  byLevel: Record<LevelRow, Part>;
  byType: { type: TrainingType; n: number; sec: number }[];
  /** A workout counts in full in each of its tags, so these don't add up to the total. */
  byTag: ({ tag: string } & Part)[];
  days: DaySum[];
  /** Workouts done without being planned, already part of `app`. */
  unplanned: Part;
  /** Trained time of what was planned and done, and how many done sessions have none recorded. */
  done: { n: number; plannedSec: number; actualSec: number; unknown: number };
}

/** Counts as training: a workout or training elsewhere that wasn't skipped. */
export const counts = (i: PlanItem) => i.source !== 'busy' && i.status !== 'skipped';
const part = (): Part => ({ n: 0, sec: 0 });
const add = (p: Part, n: number, sec: number) => { p.n += n; p.sec += sec; };

/** Seconds of an item between two instants; one without a time belongs wholly to its day. */
function within(i: PlanItem, start: number, end: number, from: string, to: string): number {
  if (i.start === undefined) return i.date >= from && i.date <= to ? i.seconds : 0;
  return Math.max(0, Math.min(i.start + i.seconds * 1000, end) - Math.max(i.start, start)) / 1000;
}

/** A session is counted on the day it begins; its time is split at midnight. */
export function planStats(items: PlanItem[], from: string, to: string, timeZone: string): PlanStats {
  const edges = Array.from({ length: Math.max(0, diffDays(from, to)) + 2 }, (_, k) => zonedToUtc(plusDays(from, k), '00:00', timeZone));
  const s: PlanStats = {
    sec: 0, n: 0, app: part(), training: part(), game: part(), external: part(), activeDays: 0, unslotted: part(), unplanned: part(), carriedSec: 0, approx: false,
    byLevel: { beginner: part(), intermediate: part(), advanced: part(), none: part() }, byType: [], byTag: [], done: { n: 0, plannedSec: 0, actualSec: 0, unknown: 0 },
    days: edges.slice(0, -1).map((_, k) => ({ date: plusDays(from, k), app: 0, external: 0, sec: 0, n: 0, total: 0 })),
  };
  const types = new Map<TrainingType, Part>();
  const tags = new Map<string, { tag: string } & Part>();
  for (const i of items) {
    if (!counts(i)) continue;
    const sec = within(i, edges[0], edges.at(-1)!, from, to);
    const n = i.date >= from && i.date <= to ? 1 : 0;
    if (!n && !sec) continue;
    s.sec += sec; s.n += n;
    if (!n) s.carriedSec += sec;
    s.days.forEach((d, k) => {
      const part = within(i, edges[k], edges[k + 1], d.date, d.date);
      d[i.source === 'app' ? 'app' : 'external'] += part;
      d.sec += part;
      if (i.date === d.date) d.n += 1;
    });
    if (i.source === 'external') {
      add(s.external, n, sec);
      add(i.kind === 'game' ? s.game : s.training, n, sec);
    } else {
      add(s.app, n, sec);
      s.approx ||= !!i.approx;
      add(s.byLevel[i.level ?? 'none'], n, sec);
      const type = i.type ?? 'other';
      if (!types.has(type)) types.set(type, part());
      add(types.get(type)!, n, sec);
      if (i.start === undefined) add(s.unslotted, n, sec);
      if (i.session) add(s.unplanned, n, sec);
      for (const tag of new Map(i.tags.map((x) => [x.trim().toLowerCase(), x.trim()]))) {
        if (!tag[0]) continue;
        if (!tags.has(tag[0])) tags.set(tag[0], { tag: tag[1], ...part() });
        add(tags.get(tag[0])!, n, sec);
      }
    }
    if (i.status === 'completed' && n && !i.session && !i.adhoc) {
      s.done.n += 1; s.done.plannedSec += i.seconds;
      if (i.actualSec === undefined) s.done.unknown += 1; else s.done.actualSec += i.actualSec;
    }
  }
  let total = 0;
  for (const d of s.days) { total += d.sec; d.total = total; if (d.n) s.activeDays += 1; }
  s.byType = TRAINING_TYPES.flatMap((type) => { const p = types.get(type); return p ? [{ type, ...p }] : []; }).sort((a, b) => b.sec - a.sec);
  s.byTag = [...tags.values()].sort((a, b) => b.sec - a.sec || a.tag.localeCompare(b.tag));
  return s;
}

/** Done, of the LevelApp workouts whose time has come. One without a time is due when its day is over. No workouts due = no share. */
export function adherence(items: PlanItem[], from: string, to: string, now: number, today: string): { due: number; done: number; share?: number } {
  const due = items.filter((i) => i.source === 'app' && !i.session && i.date >= from && i.date <= to && (i.status === 'completed' || (i.end === undefined ? i.date < today : i.end <= now)));
  const done = due.filter((i) => i.status === 'completed').length;
  return { due: due.length, done, share: due.length ? done / due.length : undefined };
}

export interface GoalState { minutes?: { have: number; goal: number; left: number }; workouts?: { have: number; goal: number; left: number } }
export function goalState(s: PlanStats, p: { goalMinutes?: number; goalWorkouts?: number; goalExternal?: boolean } | undefined): GoalState {
  const have = Math.round((p?.goalExternal ? s.sec : s.app.sec) / 60);
  const row = (goal: number | undefined, x: number) => (goal ? { have: x, goal, left: Math.max(0, goal - x) } : undefined);
  return { minutes: row(p?.goalMinutes, have), workouts: row(p?.goalWorkouts, s.app.n) };
}
