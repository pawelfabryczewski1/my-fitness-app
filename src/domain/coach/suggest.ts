// What to train next, worked out from the calendar, journeys and history. No AI and nothing stored:
// every suggestion carries the facts behind it, so the person can judge it and pick something else.
import type { Circuit, Exercise, Journey, ScheduledWorkout, WorkoutSession } from '../types';
import { workoutRegions } from '../calendar/regions';
import { dateIn, diffDays, plusDays, weekdayOf } from '../calendar/time';
import { completed, isCompleted, liveSessions, quickStart, weekStart } from '../history/stats';
import { journeyProgress, journeySessions, journeyState, nextInJourney } from '../journey/journey';
import { fitsMinutes, summarizeCircuit } from '../summary/summary';
import { isMobilityWorkout, workoutLevel } from '../circuit/profile';
import { LEVEL_RANK, safetyOf } from './rules';
import { careOf, clashesIn, needsDoctor } from './safety';
import { coachLevel, defaultProfile, type CoachGoal, type CoachLevel, type CoachProfile } from './types';

export type Reason =
  | { kind: 'planned' }
  | { kind: 'missed'; date: string }
  | { kind: 'behind'; journey: string; by: number }
  | { kind: 'journey'; journey: string; done: number; perWeek: number }
  | { kind: 'lastDone'; days: number }
  | { kind: 'favourite' }
  | { kind: 'fresh'; yesterday: string[] }
  | { kind: 'neverDone' }
  // What fits your wishes, see recommend.ts:
  | { kind: 'time'; minutes: number; have: number }
  | { kind: 'goal'; goal: CoachGoal; ok: boolean }
  | { kind: 'category' | 'muscle'; keys: string[]; ok: boolean }
  | { kind: 'level'; level?: CoachLevel; ok: boolean }
  | { kind: 'equipment'; /** What you lack; empty = you have it all. */ keys: string[]; none: boolean }
  | { kind: 'miss'; of: Reason }
  // Reasons to hold back:
  | { kind: 'overlap'; regions: string[] }
  | { kind: 'hardYesterday'; rpe: number }
  | { kind: 'doneToday' }
  | { kind: 'match'; when: 'today' | 'tomorrow' | 'yesterday' };

export interface Suggestion {
  kind: 'workout' | 'rest';
  workoutId?: string;
  journeyId?: string;
  scheduleId?: string;
  reasons: Reason[];
}

export interface SuggestInput {
  /** YYYY-MM-DD in `timeZone`. */
  today: string;
  timeZone: string;
  now: number;
  circuits: Map<string, Circuit>;
  journeys: Map<string, Journey>;
  schedule: ScheduledWorkout[];
  sessions: WorkoutSession[];
  exMap: Map<string, Exercise>;
  profile?: CoachProfile;
}

const HOLD = new Set<Reason['kind']>(['overlap', 'hardYesterday', 'match', 'doneToday', 'miss']);
export const isCaution = (r: Reason) => HOLD.has(r.kind);
/** Effort from which the day after should be easy. */
const HARD_RPE = 9;
/** A missed workout older than this is left behind rather than caught up. */
const CATCH_UP_DAYS = 3;
const MAX = 4;

export const isUsable = (c: Circuit | undefined) => !!c && !c.deletedAt && !c.isDraft && c.blocks.some((b) => b.exercises.length > 0);
export const trained = (i: Pick<SuggestInput, 'sessions'>) => liveSessions(i.sessions).filter((s) => completed(s.sets).length > 0);

/** How today sits with a workout: reasons to hold back, or that it trains something else than yesterday. */
export function dayFit(i: SuggestInput): (id: string) => Reason[] {
  const matchOn = (d: string) => i.profile?.commitments.some((c) => c.kind === 'match' && c.day === weekdayOf(d));
  const match = matchOn(i.today) ? 'today' : matchOn(plusDays(i.today, 1)) ? 'tomorrow' : matchOn(plusDays(i.today, -1)) ? 'yesterday' : undefined;
  const hard = trained(i).filter((s) => dateIn(s.startedAt, i.timeZone) === plusDays(i.today, -1) && !isMobilityWorkout(s.circuitSnapshot, i.exMap));
  const topRpe = Math.max(0, ...hard.map((s) => s.rpe ?? 0));
  const worked = [...new Set(hard.flatMap((s) => workoutRegions(s.circuitSnapshot, i.exMap)))];
  const dayReasons: Reason[] = [
    ...(match ? [{ kind: 'match' as const, when: match as 'today' | 'tomorrow' | 'yesterday' }] : []),
    ...(topRpe >= HARD_RPE ? [{ kind: 'hardYesterday' as const, rpe: topRpe }] : []),
  ];
  return (id) => {
    const c = i.circuits.get(id);
    if (isMobilityWorkout(c, i.exMap)) return [];
    const regions = workoutRegions(c, i.exMap);
    const shared = regions.filter((r) => worked.includes(r));
    const hold: Reason[] = [...dayReasons, ...(shared.length ? [{ kind: 'overlap' as const, regions: shared }] : [])];
    return hold.length || !worked.length || !regions.length ? hold : [{ kind: 'fresh', yesterday: worked }];
  };
}

/**
 * Suggestions for today, best first. Empty when there is nothing to base one on, when today's training
 * is done, or when the safety questions say to see a doctor first.
 * A rest suggestion leads when a match or yesterday's work argues against every good option.
 */
export function suggestToday(i: SuggestInput): Suggestion[] {
  if (i.profile && safetyOf(i.profile).redFlag) return [];
  const usable = (id: string) => isUsable(i.circuits.get(id));
  const sessions = trained(i);
  const dayOf = (s: WorkoutSession) => dateIn(s.startedAt, i.timeZone);
  const fit = dayFit(i);

  const planned = i.schedule.filter((e) => !e.deletedAt && e.date === i.today && e.status === 'planned' && usable(e.workoutId));
  if (planned.length) {
    return planned.map((e) => ({ kind: 'workout', workoutId: e.workoutId, scheduleId: e.id, journeyId: e.journeyId, reasons: [{ kind: 'planned' }, ...fit(e.workoutId)] }));
  }
  if (sessions.some((s) => dayOf(s) === i.today)) return [];

  const found: { s: Suggestion; score: number }[] = [];
  const add = (score: number, workoutId: string, why: Reason, ids: Pick<Suggestion, 'journeyId' | 'scheduleId'> = {}) => {
    if (!usable(workoutId)) return;
    const reasons = [why, ...fit(workoutId)];
    found.push({ s: { kind: 'workout', workoutId, ...ids, reasons }, score: score - (reasons.some(isCaution) ? 100 : 0) });
  };

  for (const e of i.schedule) {
    const ago = diffDays(e.date, i.today);
    if (e.deletedAt || e.status !== 'planned' || ago < 1 || ago > CATCH_UP_DAYS) continue;
    if (e.journeyId && i.journeys.get(e.journeyId)?.status !== 'active') continue;
    if (sessions.some((s) => s.circuitId === e.workoutId && dayOf(s) >= e.date)) continue;
    add(50 - ago, e.workoutId, { kind: 'missed', date: e.date }, { scheduleId: e.id, journeyId: e.journeyId });
  }

  const liveIds = new Set([...i.circuits.keys()].filter(usable));
  for (const j of i.journeys.values()) {
    if (j.deletedAt || j.status !== 'active') continue;
    const p = journeyProgress(j, sessions, i.now, liveIds);
    const state = journeyState(j, p, i.now);
    if (state.kind !== 'onTrack' && state.kind !== 'behind' && state.kind !== 'open') continue;
    const next = nextInJourney(j, sessions, liveIds, i.now);
    if (!next) continue;
    const done = journeySessions(j, sessions).filter((s) => s.startedAt >= weekStart(i.now) && isCompleted(s)).length;
    if (state.kind === 'behind') add(30 + Math.min(state.by, 9), next, { kind: 'behind', journey: j.name, by: state.by }, { journeyId: j.id });
    else add(20, next, { kind: 'journey', journey: j.name, done, perWeek: p.weekly }, { journeyId: j.id });
  }

  // Workouts you know: the one you haven't done for longest comes first, never one from the last two days.
  for (const c of quickStart([...i.circuits.values()], sessions, 12)) {
    const last = sessions.find((s) => s.circuitId === c.id);
    if (!last) { add(5, c.id, { kind: 'favourite' }); continue; }
    const days = diffDays(dayOf(last), i.today);
    if (days >= 2) add(5 + Math.min(days, 10) / 2, c.id, { kind: 'lastDone', days });
  }

  found.sort((a, b) => b.score - a.score);
  const out = found.filter((f, n) => found.findIndex((x) => x.s.workoutId === f.s.workoutId) === n).slice(0, MAX).map((f) => f.s);
  if (!out.length) return [];
  const holding = out[0].reasons.filter(isCaution);
  return holding.length ? [{ kind: 'rest', reasons: holding }, ...out] : out;
}

/** Whether a workout may be offered to somebody: not above their level (unless they know it) and nothing they go easy on. */
export function suits(i: SuggestInput): (c: Circuit) => boolean {
  const profile = i.profile ?? defaultProfile();
  const done = trained(i);
  // Nothing told about experience: three finished workouts of a level show it as well.
  const told = profile.monthsTraining !== undefined || !!profile.levelOverride;
  const shown = told ? [] : done.filter(isCompleted).map((s) => LEVEL_RANK[workoutLevel(s.circuitSnapshot, i.exMap) ?? 'beginner']);
  const rank = Math.max(LEVEL_RANK[coachLevel(profile)], ...[1, 2].filter((r) => shown.filter((x) => x >= r).length >= 3));
  const care = careOf(i.profile);
  const known = new Set(done.map((s) => s.circuitId));
  return (c) => {
    const level = workoutLevel(c, i.exMap);
    return (known.has(c.id) || c.isFavorite || !level || LEVEL_RANK[level] <= rank) && !clashesIn(c, i.exMap, care).length;
  };
}

/**
 * One workout for the time you have: it fits the minutes, the equipment you ticked, your level and what you go
 * easy on, and uses most of that time. A workout you have done or marked ★ may be above your level.
 * Today's suggestions come first; workouts that clash with yesterday or a match, or that you just did, come last.
 */
export function quickWorkout(i: SuggestInput, minutes: number, available: Set<string>): Circuit | undefined {
  if (needsDoctor(i.profile)) return undefined;
  const allowed = suits(i);
  const suggested = suggestToday(i).map((s) => s.workoutId);
  const fit = dayFit(i);
  const recent = new Set(trained(i).filter((s) => diffDays(dateIn(s.startedAt, i.timeZone), i.today) <= 1).map((s) => s.circuitId));
  let best: { c: Circuit; score: number } | undefined;
  for (const c of i.circuits.values()) {
    if (!isUsable(c) || !allowed(c)) continue;
    const { totalSec, equipmentKeys } = summarizeCircuit(c, (id) => i.exMap.get(id));
    if (!fitsMinutes(totalSec, minutes) || !equipmentKeys.every((k) => available.has(k))) continue;
    const score = (totalSec / (minutes * 60)) * 20 + (suggested.includes(c.id) ? 10 : 0) + (c.isFavorite ? 4 : 0)
      - (recent.has(c.id) ? 30 : 0) - (fit(c.id).some(isCaution) ? 100 : 0);
    if (!best || score > best.score || (score === best.score && c.name.localeCompare(best.c.name) < 0)) best = { c, score };
  }
  return best?.c;
}
