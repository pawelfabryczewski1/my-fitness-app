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
  const weeks = new Set(done.map((s) => mondayOf(s.date)));

  let streak = 0;
  if (first) {
    // This week is still running, so it can add to the streak but never end it.
    for (let w = mondayOf(today), current = true; w >= mondayOf(first); w = plusDays(w, -7), current = false) {
      if (weeks.has(w)) streak++;
      else if (!current && !Array.from({ length: 7 }, (_, i) => plusDays(w, i)).every(isRest)) break;
    }
  }
  const days = first ? Math.min(28, Math.max(7, diffDays(first, today) + 1)) : 28;
  const recent = done.filter((s) => s.date > plusDays(today, -days)).length;
  return { week: since(mondayOf(today)), month: since(firstOfMonth(today)), total: since(''), streak, perWeek: Math.round((recent / (days / 7)) * 10) / 10 };
}
