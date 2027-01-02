// The load of a workout where it isn't on the plan: in the Workouts list and on its own page.
import { liveQuery } from 'dexie';
import { useSyncExternalStore } from 'react';
import { db } from '../../data/db';
import { calendarDefaults } from '../../domain/calendar/schedule';
import { dateIn } from '../../domain/calendar/time';
import { effortBase, loadOf, workoutEffort, type EffortBase } from '../../domain/planner/effort';
import { levelOf, levelsAt, type Range, type Scale } from '../../domain/planner/levels';
import { RATINGS } from '../../domain/planner/ratings';
import type { Circuit } from '../../domain/types';
import { loadLevelsOn } from './flag';

interface Base { effort: EffortBase; scale: Scale; week?: Range }
let base: Base | undefined;
let stop: (() => void) | undefined;
const listeners = new Set<() => void>();
/** One question to the database for all cards together, only while one of them is on screen. */
function follow(changed: () => void) {
  listeners.add(changed);
  stop ??= (() => {
    const sub = liveQuery(async () => {
      const [sessions, commitments, settings] = await Promise.all([db.sessions.toArray(), db.commitments.toArray(), db.settings.get('settings')]);
      const cal = calendarDefaults(settings?.calendar);
      const levels = levelsAt(cal.planner), today = dateIn(Date.now(), cal.timeZone);
      return { effort: effortBase(RATINGS, sessions, commitments, cal.planner?.personalEffort !== false), scale: levels.scale(today), week: levels.week(today) };
    }).subscribe({ next: (x) => { base = x; listeners.forEach((f) => f()); }, error: (e) => console.error('load', e) });
    return () => sub.unsubscribe();
  })();
  return () => { listeners.delete(changed); if (!listeners.size) { stop?.(); stop = undefined; } };
}
const none = () => () => undefined;

export function useWorkoutLoad(c: Circuit, seconds: number) {
  const on = loadLevelsOn() && !c.isDraft && seconds > 0;
  const b = useSyncExternalStore(on ? follow : none, () => (on ? base : undefined), () => undefined);
  if (!b) return undefined;
  const e = workoutEffort(c, seconds, b.effort);
  if (e.value === undefined) return undefined;
  const au = loadOf(e.value, seconds);
  return { au, effort: e.value, provisional: !!e.provisional, level: levelOf(au, b.scale.day), share: b.week?.min ? au / b.week.min : undefined };
}
