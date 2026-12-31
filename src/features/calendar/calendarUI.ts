import { useMemo } from 'react';
import { create } from 'zustand';
import { useCircuits, useCommitments, useExerciseMap, useJourneys, useSchedule, useSessions, useSettings } from '../../data/hooks';
import { calendarDefaults } from '../../domain/calendar/schedule';
import { shownEntries } from '../../domain/calendar/day';
import { dateIn } from '../../domain/calendar/time';
import type { Circuit, Exercise, Journey, ScheduledWorkout } from '../../domain/types';

/** Opens the "Add to calendar" / edit sheet from anywhere (workout card long-press, builder, calendar, Today card). */
interface ScheduleUI {
  draft?: { workoutId?: string; date?: string; journeyId?: string; edit?: ScheduledWorkout };
  open: (d: NonNullable<ScheduleUI['draft']>) => void;
  close: () => void;
}
export const useScheduleUI = create<ScheduleUI>()((set) => ({
  open: (draft) => set({ draft }),
  close: () => set({ draft: undefined }),
}));

/** Everything the calendar screens read, in one place. Undefined while loading. */
export function useCalendarData() {
  const settings = useSettings();
  const schedule = useSchedule();
  const circuits = useCircuits();
  const journeys = useJourneys();
  const sessions = useSessions();
  const exMap = useExerciseMap();
  const commitments = useCommitments();
  return useMemo(() => {
    if (!settings || !schedule || !circuits || !journeys || !sessions || !exMap || !commitments) return undefined;
    const cal = calendarDefaults(settings.calendar);
    return {
      settings, cal, schedule, sessions, commitments,
      /** The schedule as shown: finished workouts on the day and time they were done. */
      shown: shownEntries(schedule, sessions, cal.timeZone),
      plannedMin: new Map<string, number>(schedule.map((e) => [e.id, e.durationMin])), exMap: exMap as Map<string, Exercise>,
      circuits: new Map<string, Circuit>(circuits.map((c) => [c.id, c])),
      journeys: new Map<string, Journey>(journeys.filter((j) => !j.deletedAt).map((j) => [j.id, j])),
      today: dateIn(Date.now(), cal.timeZone),
    };
  }, [settings, schedule, circuits, journeys, sessions, exMap, commitments]);
}
export type CalendarData = NonNullable<ReturnType<typeof useCalendarData>>;

const fmtCache = new Map<string, Intl.DateTimeFormat>();
/** Formats a YYYY-MM-DD date (treated as a plain calendar date). */
export function fmtDay(d: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const key = JSON.stringify(opts);
  let f = fmtCache.get(key);
  if (!f) { f = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }); fmtCache.set(key, f); }
  const [y, m, dd] = d.split('-').map(Number);
  return f.format(new Date(Date.UTC(y, m - 1, dd, 12)));
}
