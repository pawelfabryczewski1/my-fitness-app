// A suggested week that comes close to your target mix, made of workouts you already have. It is a draft: every day can
// be changed before anything goes to the calendar.
import { plusDays, weekdayOf } from '../calendar/time';
import { SESSIONS_BY_LEVEL } from '../coach/rules';
import { coachLevel, type CoachProfile } from '../coach/types';
import type { LogRow } from '../history/analytics';
import type { Exercise, ScheduledWorkout } from '../types';
import { overlap, sessionMix, type Mix } from './analysis';
import { noShares, sharesOf, type Goals, type Shares } from './goals';
import { canDo, forAMoment, tooHard, type Candidate } from './recommend';
import { DIMENSIONS } from './taxonomy';

/** Mostly mobility, stretching or balance: fine the day after hard work. Everything else counts as demanding. */
export const isEasy = (m: Mix) => m.share.mobility + m.share.flexibility + m.share.balance >= 0.5;
export const maxHardDays = (p: CoachProfile) => (coachLevel(p) === 'beginner' ? 3 : 4);
const EXTRA_MIN = 20;
/** The day's own workout is a real session: this part of your session time, but 20 minutes is always enough. */
const MAIN_PART = 0.45;

/** What is on a day already: done or on the calendar. */
export interface Taken { id: string; name: string; minutes: number; mix?: Mix; hard: boolean; done: boolean }
export interface WeekInput {
  /** The seven days, first one first. */
  dates: string[];
  candidates: Candidate[];
  goals: Goals;
  profile: CoachProfile;
  available: Set<string>;
  taken: Map<string, Taken[]>;
  /** Days marked as rest. */
  rest: Set<string>;
  /** The day before the week starts was demanding. */
  hardBefore: boolean;
  /** Add a short easy workout to a training day when there is time left. */
  extras: boolean;
  /** Workouts done lately: used only when nothing else fits. */
  recent: Set<string>;
  /** Another suggestion for the same answers. */
  shuffle?: number;
}
export interface PlanItem { key: string; date: string; workoutId: string; /** The short easy one next to the day's workout. */ extra?: boolean }

/** Effort from which a finished workout counts as demanding, when you rated it. */
const HARD_RPE = 7;
/** What the calendar and history already hold: finished workouts, and planned ones from today on. */
export function takenOn(date: string, today: string, schedule: ScheduledWorkout[], log: LogRow[], byId: Map<string, Candidate>, exMap: Map<string, Exercise>): Taken[] {
  const done = log.filter((r) => r.date === date && r.done).map((r): Taken => {
    const mix = sessionMix(r.s, exMap);
    return { id: r.s.circuitId, name: r.s.circuitSnapshot?.name ?? '—', minutes: Math.max(1, Math.round(r.ms / 60_000)), mix, hard: r.s.rpe !== undefined ? r.s.rpe >= HARD_RPE : !!mix && !isEasy(mix), done: true };
  });
  const open = schedule.filter((e) => !e.deletedAt && e.status === 'planned' && e.date === date && date >= today).flatMap((e): Taken[] => {
    const x = byId.get(e.workoutId);
    return x ? [{ id: e.workoutId, name: x.c.name, minutes: e.durationMin, mix: x.mix, hard: !isEasy(x.mix), done: false }] : [];
  });
  return [...done, ...open];
}

const matchOn = (p: CoachProfile, date: string) => p.commitments.some((c) => c.kind === 'match' && c.day === weekdayOf(date));

/** Time per area of a list of workouts, as shares, and in all. */
export function mixTotal(list: { mix?: Mix; minutes: number }[]): { share: Shares; minutes: number } {
  const known = list.filter((x) => x.mix);
  const minutes = known.reduce((n, x) => n + x.minutes, 0);
  return { minutes, share: minutes ? sharesOf((d) => known.reduce((n, x) => n + x.minutes * x.mix!.share[d], 0) / minutes) : noShares() };
}

/** Every way to pick `n` of the list. At most 35 for a week. */
const choose = <T,>(list: T[], n: number): T[][] => (n <= 0 ? [[]] : list.length < n ? [] : [...choose(list.slice(1), n - 1).map((r) => [list[0], ...r]), ...choose(list.slice(1), n)]);

/** The days to train on: your free days without a workout, a match or a rest mark, as far apart as possible. */
export function trainingDates(i: WeekInput): string[] {
  const busy = i.dates.filter((d) => i.taken.get(d)?.length || matchOn(i.profile, d));
  const open = i.dates.filter((d) => i.profile.freeDays.includes(weekdayOf(d)) && !busy.includes(d) && !i.rest.has(d));
  const sessions = i.dates.filter((d) => i.taken.get(d)?.length).length;
  const wanted = Math.min(open.length, Math.max(0, (i.profile.sessionsPerWeek ?? SESSIONS_BY_LEVEL[coachLevel(i.profile)]) - sessions));
  const crowding = (days: string[]) => {
    const at = [...days, ...busy].map((d) => i.dates.indexOf(d)).sort((a, b) => a - b);
    return at.slice(1).reduce((n, x, k) => n + 1 / (x - at[k]) ** 2, 0);
  };
  return choose(open, wanted).reduce((best, days) => (crowding(days) < crowding(best) - 1e-9 ? days : best), open.slice(0, wanted));
}

const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000; };

export function planBalancedWeek(i: WeekInput): PlanItem[] {
  const dates = trainingDates(i);
  const pool = i.candidates.filter((x) => canDo(x, i.available, i.profile.sessionMinutes) && !tooHard(x, i.profile) && !forAMoment(x.c) && x.minutes >= 5);
  const long = pool.filter((x) => x.minutes >= Math.min(20, i.profile.sessionMinutes * MAIN_PART));
  const sessions = long.length ? long : pool;
  const fixed = [...i.taken.values()].flat();
  const hardTaken = (d: string) => !!i.taken.get(d)?.some((x) => x.hard);
  const mains = new Map<string, Candidate>();
  const extras = new Map<string, Candidate>();
  const hardOn = (d: string) => hardTaken(d) || (mains.has(d) && !isEasy(mains.get(d)!.mix));
  const mayBeHard = (d: string) => {
    const before = plusDays(d, -1);
    const after = plusDays(d, 1);
    if (before < i.dates[0] ? i.hardBefore : hardOn(before)) return false;
    if (hardOn(after) || matchOn(i.profile, after) || matchOn(i.profile, before)) return false;
    return i.dates.filter((x) => x !== d && hardOn(x)).length < maxHardDays(i.profile);
  };
  const value = () => {
    const chosen = [...mains.values(), ...extras.values()];
    const { share } = mixTotal([...fixed, ...chosen]);
    let v = overlap(share, i.goals.targets) * 100;
    for (const x of mains.values()) v += Math.min(1, x.minutes / i.profile.sessionMinutes) * 4;
    for (const x of chosen) {
      v += i.goals.areas.reduce((n, a) => n + (x.mix.areas.get(a) ?? 0), 0) * 2 + (x.c.isFavorite ? 1 : 0) - (i.recent.has(x.c.id) ? 3 : 0);
      if (i.shuffle) v += hash(`${x.c.id}:${i.shuffle}`) * 12;
    }
    return v;
  };
  const used = () => new Set([...mains.values(), ...extras.values()].map((x) => x.c.id).concat(fixed.map((x) => x.id)));
  const improve = (slot: Map<string, Candidate>, d: string, options: Candidate[], optional: boolean) => {
    const now = slot.get(d);
    slot.delete(d);
    const taken = used();
    let best: Candidate | undefined;
    let top = optional ? value() + 1 : -Infinity;
    for (const x of options) {
      if (taken.has(x.c.id)) continue;
      slot.set(d, x);
      const v = value();
      if (v > top) { top = v; best = x; }
      slot.delete(d);
    }
    if (best) slot.set(d, best);
    return best !== now;
  };
  // Fill the days, then go over them again: a later day may make another choice better.
  for (let round = 0; round < 4; round++) {
    let changed = false;
    for (const d of dates) {
      const hard = (() => { const now = mains.get(d); mains.delete(d); const ok = mayBeHard(d); if (now) mains.set(d, now); return ok; })();
      changed = improve(mains, d, sessions.filter((x) => hard || isEasy(x.mix)), false) || changed;
      if (!i.extras) continue;
      const left = i.profile.sessionMinutes - (mains.get(d)?.minutes ?? i.profile.sessionMinutes);
      changed = improve(extras, d, pool.filter((x) => isEasy(x.mix) && x.minutes <= Math.min(EXTRA_MIN, left)), true) || changed;
    }
    if (!changed) break;
  }
  return dates.flatMap((date) => [
    ...(mains.has(date) ? [{ key: `${date}-main`, date, workoutId: mains.get(date)!.c.id }] : []),
    ...(extras.has(date) ? [{ key: `${date}-extra`, date, workoutId: extras.get(date)!.c.id, extra: true }] : []),
  ]);
}

export type WeekNote = { kind: 'hardInRow'; date: string; after: string } | { kind: 'manyHard'; days: number; max: number } | { kind: 'long'; date: string; minutes: number; have: number };
/** Things worth knowing about the week as it stands, after your own changes too. Nothing is blocked. */
export function weekNotes(days: { date: string; items: { mix?: Mix; minutes: number; hard?: boolean }[] }[], p: CoachProfile, hardBefore: boolean): WeekNote[] {
  const hard = (d: (typeof days)[number]) => d.items.some((x) => x.hard ?? (x.mix ? !isEasy(x.mix) : false));
  const out: WeekNote[] = [];
  days.forEach((d, n) => {
    if (hard(d) && (n ? hard(days[n - 1]) : hardBefore)) out.push({ kind: 'hardInRow', date: d.date, after: plusDays(d.date, -1) });
    const minutes = d.items.reduce((s, x) => s + x.minutes, 0);
    if (minutes > p.sessionMinutes + 5 && d.items.length) out.push({ kind: 'long', date: d.date, minutes, have: p.sessionMinutes });
  });
  const count = days.filter(hard).length;
  if (count > maxHardDays(p)) out.push({ kind: 'manyHard', days: count, max: maxHardDays(p) });
  return out;
}

/** Areas the planned week leaves under half of the target. */
export const shortInWeek = (share: Shares, target: Shares) => DIMENSIONS.filter((d) => target[d] >= 0.05 && share[d] < target[d] / 2);
