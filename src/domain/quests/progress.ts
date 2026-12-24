import { diffDays, mondayOf, plusDays, dateIn, zonedToUtc } from '../calendar/time';
import { weekStreaks } from '../history/consistency';
import type { WorkoutSession } from '../types';
import { contributions, countedIds, unknownReps, type Contribution, type History } from './count';
import type { Measure, Quest, QuestDef } from './types';

export type QuestStatus = 'done' | 'expired' | 'paused' | 'scheduled' | 'active';
export interface QuestLevel { target: number; reached: boolean; /** The day it was reached. */ on?: string }
export interface QuestProgress {
  status: QuestStatus;
  /** Whole reps, seconds, minutes and so on. */
  value: number;
  /** Weeks in a row right now (streak only). */
  current?: number;
  levels: QuestLevel[];
  /** The one you are working on; the last one when all are reached. */
  level: number;
  target: number;
  left: number;
  /** Part of the way to the current target, 0 to 1. */
  pct: number;
  /** Days left, today included; only with an end date. */
  daysLeft?: number;
  /** What counted, oldest first. */
  list: Contribution[];
  /** Workouts with sets that would count, if their repetitions were known. */
  missing: WorkoutSession[];
}

const whole = (n: number) => Math.floor(n + 1e-6);
const pausedAt = (q: Quest, at: number) => (q.pauses ?? []).some((p) => at >= p.from && at < (p.to ?? Infinity));
export const isPaused = (q: Quest) => !!q.pauses?.some((p) => p.to === undefined);
const inWindow = (q: Quest, c: { date: string; at: number }) => c.date >= (q.countFrom ?? q.startDate) && (!q.endDate || c.date <= q.endDate) && !pausedAt(q, c.at);

/** Progress, worked out from scratch every time: changing, deleting or restoring a workout corrects it by itself. */
export function questProgress(q: Quest, def: Pick<QuestDef, 'measure' | 'levels'>, h: History): QuestProgress {
  const m = def.measure;
  let list = contributions(m, h).filter((c) => inWindow(q, c));
  const levels: QuestLevel[] = def.levels.map((target) => ({ target, reached: false }));
  const reach = (value: number, on: string) => { for (const l of levels) if (!l.reached && value >= l.target) { l.reached = true; l.on = on; } };
  let value = 0;
  let current: number | undefined;
  if (m.kind === 'streak') {
    // A week you paused neither adds nor ends it, like a week of rest days.
    const isRest = (d: string) => h.isRest(d) || (!!q.pauses?.length && pausedAt(q, zonedToUtc(d, '12:00', h.timeZone)));
    const days = [...new Set(list.map((c) => c.date))];
    const firstOfWeek = days.filter((d, i) => i === 0 || mondayOf(d) !== mondayOf(days[i - 1]));
    firstOfWeek.forEach((d, i) => { value = weekStreaks(firstOfWeek.slice(0, i + 1), { today: d, isRest }).longest; reach(value, d); });
    current = weekStreaks(days, { today: q.endDate && q.endDate < h.today ? q.endDate : h.today, isRest }).current;
  } else {
    if (m.kind === 'days') list = list.filter((c, i) => c.date !== list[i - 1]?.date);
    let sum = 0;
    for (const c of list) { sum += c.amount; reach(whole(sum), c.date); }
    value = whole(sum);
  }
  const at = levels.findIndex((l) => !l.reached);
  const level = at < 0 ? levels.length - 1 : at;
  const target = levels[level]?.target ?? 0;
  const paused = isPaused(q);
  const ref = paused ? dateIn(q.pauses!.find((p) => p.to === undefined)!.from, h.timeZone) : h.today;
  const status: QuestStatus = at < 0 ? 'done' : paused ? 'paused' : q.endDate && q.endDate < h.today ? 'expired' : q.startDate > h.today ? 'scheduled' : 'active';
  const ids = m.kind === 'reps' ? countedIds(m)! : undefined;
  const missing = ids ? h.sessions.filter((s) => !s.deletedAt && inWindow(q, { date: dateIn(s.startedAt, h.timeZone), at: s.startedAt }) && unknownReps(s, ids).length > 0) : [];
  return {
    status, value, current, levels, level, target, left: Math.max(0, target - value), pct: target ? Math.min(1, value / target) : 0,
    daysLeft: q.endDate ? Math.max(0, diffDays(ref > q.startDate ? ref : q.startDate, q.endDate) + 1) : undefined, list, missing,
  };
}

export interface Pace { /** Needed on each day that is left. */ need: number; /** Your daily average of the last four weeks. */ recent: number; heavy: boolean }
/** Needing more than this many times your recent average is worth a warning. Our own choice, not a norm. */
export const HEAVY = 2;

/** What a challenge asks per day, next to what you did lately. Only for amounts that add up. */
export function pace(p: Pick<QuestProgress, 'left' | 'daysLeft'>, m: Measure, h: History): Pace | undefined {
  if (!p.daysLeft || !p.left || m.kind === 'streak' || m.kind === 'days') return undefined;
  const from = plusDays(h.today, -28);
  const recent = contributions(m, h).filter((c) => c.date >= from && c.date < h.today).reduce((n, c) => n + c.amount, 0) / 28;
  const need = p.left / p.daysLeft;
  return { need, recent, heavy: need > recent * HEAVY };
}

const pauseDays = (p: { from: number; to?: number }, tz: string) => (p.to === undefined ? 0 : diffDays(dateIn(p.from, tz), dateIn(p.to, tz)));
/** From the beginning, today, with the days it had: those a pause added are left out. */
export const restarted = (q: Quest, today: string, tz: string): Partial<Quest> => ({
  startDate: today, countFrom: undefined, pauses: undefined,
  endDate: q.endDate && plusDays(today, diffDays(q.startDate, q.endDate) - (q.pauses ?? []).reduce((n, p) => n + pauseDays(p, tz), 0)),
});
/** Counting again: the end moves by the days it was paused. */
export const resumed = (q: Quest, now: number, tz: string): Pick<Quest, 'pauses' | 'endDate'> => {
  const open = q.pauses?.find((p) => p.to === undefined);
  if (!open) return { pauses: q.pauses, endDate: q.endDate };
  const done = { ...open, to: now };
  return { pauses: q.pauses!.map((p) => (p === open ? done : p)), endDate: q.endDate && plusDays(q.endDate, pauseDays(done, tz)) };
};

/** Why a target can't be reached in the time given. */
export function impossible(m: Measure, target: number, days: number | undefined): 'days' | 'weeks' | undefined {
  if (!days) return undefined;
  if (m.kind === 'days' && target > days) return 'days';
  // Even a period that starts on a Sunday touches at most this many weeks.
  if (m.kind === 'streak' && target > Math.ceil((days + 6) / 7)) return 'weeks';
  return undefined;
}

export interface Joined { q: Quest; def: QuestDef; p: QuestProgress }

/** What one workout changed: how much it added and which levels it brought. */
export interface QuestGain { q: Quest; def: QuestDef; before: QuestProgress; after: QuestProgress; added: number; reached: QuestLevel[]; /** Its repetitions still have to be filled in. */ missing: boolean }

export function gains(joined: { q: Quest; def: QuestDef }[], h: History, s: WorkoutSession): QuestGain[] {
  const others = h.sessions.filter((x) => x.id !== s.id);
  return joined.flatMap(({ q, def }): QuestGain[] => {
    const before = questProgress(q, def, { ...h, sessions: others });
    const after = questProgress(q, def, { ...h, sessions: [...others, s] });
    const missing = after.missing.some((x) => x.id === s.id);
    const added = after.value - before.value;
    // A finished one has nothing left to celebrate or ask for.
    if (before.status === 'done' || (!missing && !after.list.some((c) => c.id === s.id))) return [];
    return [{ q, def, before, after, added, reached: after.levels.filter((l, i) => l.reached && !before.levels[i].reached), missing }];
  });
}

/** The one card on Today: closest to its end or its target. */
export function closest(joined: Joined[]): Joined | undefined {
  const score = ({ p }: Joined) => Math.max(p.pct, p.daysLeft === undefined ? 0 : 1 - (p.daysLeft - 1) / 7);
  return joined.filter((j) => j.p.status === 'active').sort((a, b) => score(b) - score(a) || a.q.createdAt - b.q.createdAt)[0];
}
