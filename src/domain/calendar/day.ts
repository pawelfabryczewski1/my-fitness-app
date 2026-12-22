// What a day looks like: rest, planned, done. One place for the calendar, Today and the training streak.
import { isCompleted } from '../history/stats';
import type { CalendarSettings, ScheduledWorkout, WorkoutSession } from '../types';
import { sortEntries } from './schedule';
import { dateIn, timeIn, weekdayOf } from './time';

type RestSettings = Pick<CalendarSettings, 'restDates' | 'restWeekdays'>;

/** Marked as rest by you. Nothing is planned on such a day (planning something clears the mark). */
export const isMarkedRest = (date: string, cal: RestSettings) => cal.restDates?.[date] === true;

/** A rest day: marked, or one of your weekly rest days with nothing planned on it. */
export function isRestDay(date: string, cal: RestSettings, entries: Pick<ScheduledWorkout, 'status'>[] = []): boolean {
  if (cal.restDates?.[date] !== undefined) return cal.restDates[date];
  return !!cal.restWeekdays?.includes(weekdayOf(date)) && !entries.some((e) => e.status !== 'skipped');
}

/** Entries as the calendar shows them: a finished one sits on the day and time it was really done, the same as in History. */
export function shownEntries(entries: ScheduledWorkout[], sessions: WorkoutSession[], tz: string): ScheduledWorkout[] {
  const byId = new Map(sessions.map((s) => [s.id, s]));
  return entries.map((e) => {
    const s = e.status === 'completed' && e.completedSessionId ? byId.get(e.completedSessionId) : undefined;
    return s ? { ...e, date: dateIn(s.startedAt, tz), startTime: timeIn(s.startedAt, tz), allDay: false, durationMin: Math.max(1, Math.round(s.activeDurationMs / 60_000)) } : e;
  }).sort(sortEntries);
}

export type DayStatus = 'rest' | 'free' | 'planned' | 'partly' | 'done' | 'missed';
export interface DayOverview {
  status: DayStatus;
  /** Workouts on the calendar, without skipped ones. */
  planned: number;
  /** Finished workouts, planned or not. */
  done: number;
  left: number;
  /** Planned time of the workouts still to do. */
  leftMin: number;
  /** Planned time of the whole day; a finished workout counts with the time it was planned for. */
  plannedMin: number;
  trainedMin: number;
}

/**
 * `entries`: what is shown on the day; `extra`: finished workouts that were not on the calendar;
 * `plannedMinOf`: the planned length of an entry (shown entries carry the real one once done).
 */
export function dayOverview(date: string, today: string, entries: ScheduledWorkout[], extra: WorkoutSession[], cal: RestSettings, plannedMinOf: (e: ScheduledWorkout) => number = (e) => e.durationMin): DayOverview {
  const on = entries.filter((e) => e.status !== 'skipped');
  const finished = on.filter((e) => e.status === 'completed');
  const open = on.filter((e) => e.status !== 'completed');
  const done = finished.length + extra.filter(isCompleted).length;
  const sum = (list: ScheduledWorkout[], of: (e: ScheduledWorkout) => number) => list.reduce((n, e) => n + of(e), 0);
  const status: DayStatus = open.length ? (date < today ? 'missed' : done ? 'partly' : 'planned') : done ? 'done' : isRestDay(date, cal, entries) ? 'rest' : 'free';
  return {
    status, planned: on.length, done, left: open.length, leftMin: sum(open, plannedMinOf), plannedMin: sum(on, plannedMinOf),
    trainedMin: sum(finished, (e) => e.durationMin) + Math.round(extra.reduce((n, s) => n + s.activeDurationMs, 0) / 60_000),
  };
}
