// Pure scheduling rules: create, edit, link to finished workouts, plan journeys, shift plans.
import { ulid } from 'ulid';
import type { CalendarSettings, Journey, JourneyPlan, ScheduledWorkout, ScheduleStatus, WorkoutSession } from '../types';
import { expand, toRRule, type Recurrence } from './recurrence';
import { DEFAULT_TZ, dateIn, diffDays, minutesOf, plusDays, weekdayOf, zonedToUtc } from './time';

export const LOCAL_USER = 'local';
/** Reminder offset meaning "the evening before, 20:00". */
export const EVENING_BEFORE = -1;
export const EVENING_TIME = '20:00';
/** Anytime-that-day workouts are reminded relative to this time. */
export const ANYTIME_REMINDER_BASE = '09:00';

export function calendarDefaults(c?: Partial<CalendarSettings>): CalendarSettings {
  return { timeZone: DEFAULT_TZ, defaultTime: '18:00', defaultReminders: [60], feedPrivacy: 'full', muscleWarning: true, ...c };
}

export interface EntryInput {
  workoutId: string;
  journeyId?: string;
  date: string;
  startTime?: string;
  durationMin: number;
  reminderOffsets?: number[];
  note?: string;
  timeZone: string;
}

/** Recomputes the UTC instant after the date, time or zone changed. */
export function placed<T extends Pick<ScheduledWorkout, 'date' | 'startTime' | 'timeZone'>>(e: T): T & { allDay: boolean; startUtc?: number } {
  const allDay = !e.startTime;
  return { ...e, allDay, startUtc: allDay ? undefined : zonedToUtc(e.date, e.startTime!, e.timeZone) };
}

export function newEntry(i: EntryInput, now = Date.now()): ScheduledWorkout {
  return placed({
    id: ulid(), userId: LOCAL_USER, workoutId: i.workoutId, journeyId: i.journeyId, date: i.date, startTime: i.startTime || undefined,
    timeZone: i.timeZone, durationMin: Math.max(1, Math.round(i.durationMin)), allDay: !i.startTime, reminderOffsets: i.reminderOffsets ?? [],
    status: 'planned', note: i.note?.trim() || undefined, createdAt: now, updatedAt: now,
  });
}

/** One row per occurrence, all sharing a seriesId and the RRULE. Days marked as rest are left out. */
export function newSeries(i: EntryInput, r: Recurrence, now = Date.now(), isRest: (date: string) => boolean = () => false): ScheduledWorkout[] {
  const seriesId = ulid();
  const rule = toRRule(r);
  return expand(i.date, r).filter((date) => !isRest(date)).map((date) => ({ ...newEntry({ ...i, date }, now), seriesId, recurrenceRule: rule }));
}

/** What to show: a planned workout whose day has passed is "missed". */
export function displayStatus(e: ScheduledWorkout, today: string): ScheduleStatus {
  return e.status === 'planned' && e.date < today ? 'missed' : e.status;
}

export const live = (all: ScheduledWorkout[]) => all.filter((e) => !e.deletedAt);
export const sortEntries = (a: ScheduledWorkout, b: ScheduledWorkout) =>
  a.date.localeCompare(b.date) || (a.allDay === b.allDay ? (a.startTime ?? '').localeCompare(b.startTime ?? '') : a.allDay ? -1 : 1);

// ---------- edits of recurring plans ----------

export type EditScope = 'this' | 'following' | 'all';
export interface EntryPatch {
  /** Only for scope "this"; wider scopes move by the same number of days instead. */
  date?: string;
  startTime?: string | null;
  durationMin?: number;
  reminderOffsets?: number[];
  note?: string;
  workoutId?: string;
  /** null = no longer part of a journey. */
  journeyId?: string | null;
}

/**
 * The rows to write for an edit. Done and skipped days in the series keep their history;
 * only planned (or missed) days follow a "following" or "all" edit.
 */
export function editEntries(all: ScheduledWorkout[], target: ScheduledWorkout, patch: EntryPatch, scope: EditScope, now = Date.now()): ScheduledWorkout[] {
  const shift = patch.date ? diffDays(target.date, patch.date) : 0;
  const inScope = scope === 'this' || !target.seriesId
    ? [target]
    : live(all).filter((e) => e.seriesId === target.seriesId && (e.id === target.id || (e.status === 'planned' && (scope === 'all' || e.date >= target.date))));
  // Splitting a series: the edited part becomes its own series so a later "all" doesn't reach back.
  const newSeriesId = scope === 'following' && target.seriesId && live(all).some((e) => e.seriesId === target.seriesId && e.date < target.date) ? ulid() : undefined;
  return inScope.map((e) => {
    const next: ScheduledWorkout = { ...e, updatedAt: now };
    if (shift) next.date = plusDays(e.date, shift);
    if (patch.startTime !== undefined) next.startTime = patch.startTime || undefined;
    if (patch.durationMin !== undefined) next.durationMin = patch.durationMin;
    if (patch.reminderOffsets) next.reminderOffsets = patch.reminderOffsets;
    if (patch.note !== undefined) next.note = patch.note.trim() || undefined;
    if (patch.workoutId && patch.workoutId !== e.workoutId) { next.workoutId = patch.workoutId; next.snap = undefined; }
    if (patch.journeyId !== undefined && (patch.journeyId ?? undefined) !== e.journeyId) { next.journeyId = patch.journeyId ?? undefined; next.journeySlot = undefined; }
    if (shift && next.status === 'skipped') next.status = 'planned'; // a new day is a new plan
    if (scope === 'this' && e.seriesId) next.recurrenceRule = undefined; // an exception, no longer follows the rule
    if (newSeriesId) next.seriesId = newSeriesId;
    return placed(next);
  });
}

/** Rows to soft-delete for "Remove". */
export function removeEntries(all: ScheduledWorkout[], target: ScheduledWorkout, scope: EditScope, now = Date.now()): ScheduledWorkout[] {
  const rows = scope === 'this' || !target.seriesId ? [target]
    : live(all).filter((e) => e.seriesId === target.seriesId && e.status !== 'completed' && (scope === 'all' || e.date >= target.date));
  return rows.map((e) => ({ ...e, deletedAt: now, updatedAt: now }));
}

// ---------- completion linking ----------

/**
 * The scheduled entry a finished workout belongs to: same workout, still open, within one day.
 * Same journey first, then the closest day, then the closest start time.
 */
export function matchSession(all: ScheduledWorkout[], s: Pick<WorkoutSession, 'id' | 'circuitId' | 'journeyId' | 'startedAt'>, tz: string): ScheduledWorkout | undefined {
  const day = dateIn(s.startedAt, tz);
  const open = live(all).filter((e) => e.workoutId === s.circuitId && e.status === 'planned' && Math.abs(diffDays(day, e.date)) <= 1);
  const score = (e: ScheduledWorkout) =>
    (s.journeyId && e.journeyId === s.journeyId ? 0 : 1) * 1e12 + Math.abs(diffDays(day, e.date)) * 1e10 + (e.startUtc !== undefined ? Math.abs(e.startUtc - s.startedAt) : 0);
  return open.sort((a, b) => score(a) - score(b))[0];
}

/** Finished workouts that no scheduled entry points to: shown as "unplanned, completed". */
export function unplannedSessions<S extends Pick<WorkoutSession, 'id' | 'deletedAt'>>(sessions: S[], all: ScheduledWorkout[]): S[] {
  const linked = new Set(live(all).map((e) => e.completedSessionId).filter(Boolean));
  return sessions.filter((s) => !s.deletedAt && !linked.has(s.id));
}

// ---------- journey planning ----------

/** Training days of one week: the preferred days first, then the days furthest from them. */
export function trainingDays(plan: Pick<JourneyPlan, 'daysPerWeek' | 'weekdays'>): number[] {
  const n = Math.max(1, Math.min(7, plan.daysPerWeek));
  const chosen = [...new Set(plan.weekdays)].filter((d) => d >= 0 && d < 7).sort().slice(0, n);
  while (chosen.length < n) {
    // Spread the rest: pick the free day with the largest gap to any chosen day (rest days stay apart).
    let best = -1, bestGap = -1;
    for (let d = 0; d < 7; d++) {
      if (chosen.includes(d)) continue;
      const gap = chosen.length ? Math.min(...chosen.map((c) => Math.min(Math.abs(c - d), 7 - Math.abs(c - d)))) : 7 - d;
      if (gap > bestGap) { best = d; bestGap = gap; }
    }
    chosen.push(best);
  }
  return chosen.sort();
}

/** The journey's workouts in order, each repeated per its weekly count, round-robin: A B C A … Optional ones are left out. */
export function weeklySequence(j: Pick<Journey, 'workoutIds' | 'perWeek' | 'optionalIds'>, liveIds?: Set<string>): string[] {
  const ids = j.workoutIds.filter((id) => (!liveIds || liveIds.has(id)) && !j.optionalIds?.includes(id));
  const left = new Map(ids.map((id) => [id, j.perWeek?.[id] ?? 1]));
  const out: string[] = [];
  for (let more = true; more;) {
    more = false;
    for (const id of ids) if ((left.get(id) ?? 0) > 0) { out.push(id); left.set(id, left.get(id)! - 1); more = true; }
  }
  return out;
}

/** Dates on the plan's training days from `from` on (inclusive), without days marked as rest. */
export function* slotDates(plan: Pick<JourneyPlan, 'daysPerWeek' | 'weekdays'>, from: string, isRest: (date: string) => boolean = () => false): Generator<string> {
  const days = new Set(trainingDays(plan));
  for (let d = from, guard = 0; guard < 3660; d = plusDays(d, 1), guard++) if (days.has(weekdayOf(d)) && !isRest(d)) yield d;
}

export interface PlanInput {
  journey: Journey;
  plan: JourneyPlan;
  /** Guided journeys: exactly these workouts, in this order, instead of a repeating week. */
  sequence?: string[];
  durationOf: (workoutId: string) => number;
  liveIds?: Set<string>;
  timeZone: string;
  reminderOffsets: number[];
  /** Days marked as rest stay free. */
  isRest?: (date: string) => boolean;
}

/**
 * Lays the journey out: each week gets its training days filled with the journey's workouts in
 * order. If a week has fewer training days than planned sessions, the rest roll into the next days.
 */
export function planJourney(p: PlanInput, now = Date.now()): ScheduledWorkout[] {
  const seq = weeklySequence(p.journey, p.liveIds);
  if (!seq.length && !p.sequence?.length) return [];
  const total = seq.length * Math.max(1, p.plan.weeks);
  const order = p.sequence ?? Array.from({ length: total }, (_, i) => seq[i % seq.length]);
  const dates = slotDates(p.plan, p.plan.startDate, p.isRest);
  return order.map((workoutId, i) => ({
    ...newEntry({ workoutId, journeyId: p.journey.id, date: dates.next().value as string, startTime: p.plan.startTime, durationMin: p.durationOf(workoutId), reminderOffsets: p.reminderOffsets, timeZone: p.timeZone }, now),
    journeySlot: i + 1,
  }));
}

/**
 * "Shift the remaining plan forward": the missed or just skipped workout and every open one after it
 * move to the next training days, keeping their order. A missed one starts again from today, one that is
 * skipped ahead of time from the day after. Done days and other skipped days don't move.
 */
export function shiftJourneyForward(all: ScheduledWorkout[], from: ScheduledWorkout, plan: Pick<JourneyPlan, 'daysPerWeek' | 'weekdays'>, today: string, now = Date.now(), isRest?: (date: string) => boolean): ScheduledWorkout[] {
  const rest = live(all)
    .filter((e) => e.journeyId === from.journeyId && (e.id === from.id || (e.status === 'planned' && (e.date > from.date || (e.date === from.date && (e.journeySlot ?? 0) > (from.journeySlot ?? 0))))))
    .sort((a, b) => (a.journeySlot ?? 0) - (b.journeySlot ?? 0) || sortEntries(a, b));
  const taken = new Set(live(all).filter((e) => e.journeyId === from.journeyId && e.id !== from.id && e.status !== 'planned').map((e) => e.date));
  const dates = slotDates(plan, from.date < today ? today : plusDays(from.date, 1), isRest);
  return rest.map((e) => {
    let d = dates.next().value as string;
    while (taken.has(d)) d = dates.next().value as string;
    return placed({ ...e, date: d, status: 'planned' as const, updatedAt: now });
  });
}

// ---------- warnings ----------

export interface BackToBack { first: ScheduledWorkout; second: ScheduledWorkout; regions: string[] }

/** Pairs of open workouts on consecutive days that train the same body region. */
export function backToBack(entries: ScheduledWorkout[], regionsOf: (workoutId: string) => string[]): BackToBack[] {
  const open = live(entries).filter((e) => e.status !== 'skipped').sort(sortEntries);
  const out: BackToBack[] = [];
  for (const a of open) for (const b of open) {
    if (diffDays(a.date, b.date) !== 1) continue;
    const ra = new Set(regionsOf(a.workoutId));
    const shared = regionsOf(b.workoutId).filter((r) => ra.has(r));
    if (shared.length) out.push({ first: a, second: b, regions: shared });
  }
  return out;
}

// ---------- reminders ----------

/** UTC instants of an entry's reminders, after quiet hours. Reminders already past are dropped. */
export function reminderTimes(e: ScheduledWorkout, quiet: CalendarSettings['quietHours'], now = Date.now()): number[] {
  if (e.status !== 'planned' || e.deletedAt) return [];
  const start = e.startUtc ?? zonedToUtc(e.date, ANYTIME_REMINDER_BASE, e.timeZone);
  const out = new Set<number>();
  for (const off of e.reminderOffsets) {
    let at = off === EVENING_BEFORE ? zonedToUtc(plusDays(e.date, -1), EVENING_TIME, e.timeZone) : start - off * 60_000;
    if (quiet) {
      const end = quietEnd(at, quiet, e.timeZone);
      if (end !== null) at = end < start ? end : NaN; // delayed to the end of quiet hours, or skipped
    }
    if (Number.isFinite(at) && at > now) out.add(at);
  }
  return [...out].sort((a, b) => a - b);
}

/** If `at` is inside quiet hours, when they end (UTC); otherwise null. Handles 22:00–07:00 across midnight. */
export function quietEnd(at: number, q: NonNullable<CalendarSettings['quietHours']>, tz: string): number | null {
  const s = minutesOf(q.start), e = minutesOf(q.end);
  if (s === e) return null;
  const day = dateIn(at, tz);
  const t = Math.round((at - zonedToUtc(day, '00:00', tz)) / 60_000);
  const inside = s < e ? t >= s && t < e : t >= s || t < e;
  if (!inside) return null;
  const endDay = s < e || t < e ? day : plusDays(day, 1);
  return zonedToUtc(endDay, q.end, tz);
}
