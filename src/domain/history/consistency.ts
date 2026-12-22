import { dateIn, diffDays, firstOfMonth, mondayOf, plusDays } from '../calendar/time';
import type { WorkoutSession } from '../types';
import { isCompleted, liveSessions } from './stats';

export interface PeriodCount { workouts: number; minutes: number }
export interface Consistency {
  week: PeriodCount;
  month: PeriodCount;
  total: PeriodCount;
  /** Weeks in a row with a workout. */
  streak: number;
  /** Workouts a week over the last four weeks (fewer when you started later). */
  perWeek: number;
}

/**
 * Weeks in a row with a workout, now and at best, from the dates of completed workouts. This week is still
 * running, so it can add to a streak but never end it; a week of only rest days neither adds nor ends it.
 */
export function weekStreaks(dates: string[], { today, isRest }: { today: string; isRest: (date: string) => boolean }): { current: number; longest: number; /** Monday of the week that completed the longest one. */ longestEnd?: string } {
  const weeks = new Set(dates.map(mondayOf));
  const last = mondayOf(today);
  let current = 0;
  let longest = 0;
  let longestEnd: string | undefined;
  if (weeks.size) {
    for (let w = [...weeks].sort()[0]; w <= last; w = plusDays(w, 7)) {
      if (weeks.has(w)) current++;
      else if (w !== last && !Array.from({ length: 7 }, (_, i) => plusDays(w, i)).every(isRest)) current = 0;
      if (current > longest) { longest = current; longestEnd = w; }
    }
  }
  return { current, longest, longestEnd };
}

/**
 * Training numbers from the history. A workout counts when it was completed (at least half of its sets);
 * the time counts every session. A week that was all rest days neither adds to the streak nor breaks it.
 */
export function consistency(all: WorkoutSession[], { today, timeZone, isRest = () => false }: { today: string; timeZone: string; isRest?: (date: string) => boolean }): Consistency {
  const sessions = liveSessions(all).map((s) => ({ date: dateIn(s.startedAt, timeZone), ms: s.activeDurationMs, done: isCompleted(s) }));
  const since = (from: string): PeriodCount => {
    const list = sessions.filter((s) => s.date >= from);
    return { workouts: list.filter((s) => s.done).length, minutes: Math.round(list.reduce((n, s) => n + s.ms, 0) / 60_000) };
  };
  const done = sessions.filter((s) => s.done);
  const first = done.at(-1)?.date;
  const streak = weekStreaks(done.map((s) => s.date), { today, isRest }).current;
  const days = first ? Math.min(28, Math.max(7, diffDays(first, today) + 1)) : 28;
  const recent = done.filter((s) => s.date > plusDays(today, -days)).length;
  return { week: since(mondayOf(today)), month: since(firstOfMonth(today)), total: since(''), streak, perWeek: Math.round((recent / (days / 7)) * 10) / 10 };
}
