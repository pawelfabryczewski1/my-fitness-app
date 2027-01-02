import { loadJourney } from './guidedRepo';
import { evaluate, isGuided, remainingWorkouts } from '../domain/journey/engine/engine';
import { db } from './db';
import type { CalendarSettings, JourneyPlan, ScheduledWorkout, ScheduleStatus, WorkoutSession } from '../domain/types';
import {
  calendarDefaults, editEntries, live, matchSession, planJourney, placed, removeEntries, shiftJourneyForward, type EditScope, type EntryPatch,
} from '../domain/calendar/schedule';
import { isMarkedRest, isRestDay } from '../domain/calendar/day';
import { isCompleted } from '../domain/history/stats';
import { dateIn, plusDays, weekdayOf } from '../domain/calendar/time';
import { summarizeCircuit } from '../domain/summary/summary';
import { reservedMinutes } from '../domain/planner/kinds';
import { finishRows, startPlanOf } from './plannerRepo';

export async function calendarSettings() {
  return calendarDefaults((await db.settings.get('settings'))?.calendar);
}

/** Planned length of a workout in whole minutes, never less than it takes. */
export async function workoutMinutes(workoutId: string): Promise<number> {
  const c = await db.circuits.get(workoutId);
  if (!c) return 30;
  const exercises = new Map((await db.exercises.bulkGet(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))).filter(Boolean).map((e) => [e!.id, e!]));
  return reservedMinutes(summarizeCircuit(c, (id) => exercises.get(id)).totalSec);
}

async function saveRest(change: (c: CalendarSettings) => Pick<CalendarSettings, 'restDates' | 'restWeekdays'>) {
  await db.transaction('rw', db.settings, async () => {
    const s = await db.settings.get('settings');
    if (!s) return;
    const cal = calendarDefaults(s.calendar);
    await db.settings.update('settings', { calendar: { ...cal, ...change(cal) } });
  });
}

/** Planning a workout on a day marked as rest makes it a training day, so a rest day never holds an open workout. */
async function clearRest(rows: ScheduledWorkout[]) {
  const cal = await calendarSettings();
  const dates = new Set(rows.filter((e) => e.status === 'planned' && !e.deletedAt && isMarkedRest(e.date, cal)).map((e) => e.date));
  if (dates.size) await saveRest((c) => ({ restDates: Object.fromEntries(Object.entries(c.restDates ?? {}).filter(([d]) => !dates.has(d))) }));
}

export const scheduleRepo = {
  /** New ones; at the time of a commitment they get the next free time that day, or none. */
  async add(rows: ScheduledWorkout[]) { const done = await finishRows(rows); await db.schedule.bulkPut(done); await clearRest(done); },
  async put(rows: ScheduledWorkout[]) { await db.schedule.bulkPut(rows); await clearRest(rows); },
  /**
   * Marks a day (or every such weekday) as rest. Workouts still open on that day move to the next
   * day that is not a rest day, or are skipped; other weeks keep theirs and stay training days.
   */
  async markRest(date: string, { every, open }: { every?: boolean; open: 'move' | 'skip' }) {
    const planned = live(await db.schedule.where('date').equals(date).toArray()).filter((e) => e.status === 'planned');
    await saveRest((c) => {
      const restDates = { ...c.restDates };
      if (every) delete restDates[date]; else restDates[date] = true;
      return { restDates, restWeekdays: every ? [...new Set([...(c.restWeekdays ?? []), weekdayOf(date)])].sort() : c.restWeekdays };
    });
    if (!planned.length) return;
    const cal = await calendarSettings();
    let to = plusDays(date, 1);
    for (let i = 0; i < 60 && isRestDay(to, cal); i++) to = plusDays(to, 1);
    const now = Date.now();
    await db.schedule.bulkPut(open === 'move' ? await finishRows(planned.map((e) => placed({ ...e, date: to, recurrenceRule: undefined, updatedAt: now }))) : planned.map((e) => ({ ...e, status: 'skipped' as const, updatedAt: now })));
  },
  /** This one day is not a rest day; a weekly rest day stays for the other weeks. */
  async unmarkRest(date: string) {
    await saveRest((c) => {
      const restDates = { ...c.restDates };
      if (c.restWeekdays?.includes(weekdayOf(date))) restDates[date] = false; else delete restDates[date];
      return { restDates };
    });
  },
  async edit(target: ScheduledWorkout, patch: EntryPatch, scope: EditScope) {
    const all = await db.schedule.toArray();
    const rows = await finishRows(editEntries(all, target, patch, scope));
    await db.schedule.bulkPut(rows);
    await clearRest(rows);
    return rows;
  },
  async remove(target: ScheduledWorkout, scope: EditScope) {
    const rows = removeEntries(await db.schedule.toArray(), target, scope);
    await db.schedule.bulkPut(rows);
    return rows;
  },
  /** Drag and drop: same time on another day. Returns the row as it was, for Undo. */
  async move(id: string, date: string): Promise<ScheduledWorkout | undefined> {
    const e = await db.schedule.get(id);
    if (!e || e.date === date || e.status === 'completed') return;
    const [moved] = await finishRows([placed({ ...e, date, status: 'planned' as const, recurrenceRule: undefined, updatedAt: Date.now() })]);
    await db.schedule.put(moved);
    await clearRest([moved]);
    return e;
  },
  async setStatus(id: string, status: ScheduleStatus) {
    await db.schedule.update(id, { status, updatedAt: Date.now() });
  },
  /** "Plan this journey": replaces the journey's open future entries with a fresh layout. */
  async planJourney(journeyId: string, plan: JourneyPlan) {
    const j = await loadJourney(journeyId);
    if (!j) return [];
    const cs = await calendarSettings();
    const liveIds = new Set((await db.circuits.toArray()).filter((c) => !c.deletedAt && !c.isDraft).map((c) => c.id));
    const minutes = new Map<string, number>();
    for (const id of j.workoutIds) if (liveIds.has(id)) minutes.set(id, await workoutMinutes(id));
    const sequence = isGuided(j) ? remainingWorkouts(evaluate(j, await db.sessions.where('journeyId').equals(j.id).toArray()), plan.daysPerWeek, plan.weeks) : undefined;
    const rows = await finishRows(planJourney({ journey: j, plan, sequence, durationOf: (id) => minutes.get(id) ?? 30, liveIds, timeZone: cs.timeZone, reminderOffsets: cs.defaultReminders, isRest: (d) => isMarkedRest(d, cs) }));
    const now = Date.now();
    await db.transaction('rw', [db.schedule, db.journeys], async () => {
      // A sequence is planned again as a whole: everything still open moves, or a later start would leave the old dates behind.
      const old = live(await db.schedule.where('journeyId').equals(journeyId).toArray()).filter((e) => e.status === 'planned' && (sequence || e.date >= plan.startDate));
      await db.schedule.bulkPut(old.map((e) => ({ ...e, deletedAt: now, updatedAt: now })));
      await db.schedule.bulkPut(rows);
      await db.journeys.update(journeyId, { plan, updatedAt: now });
    });
    return rows;
  },
  /** "Shift the remaining plan forward" from a missed or skipped journey workout. */
  async shiftJourney(from: ScheduledWorkout) {
    const j = from.journeyId ? await db.journeys.get(from.journeyId) : undefined;
    if (!j) return [];
    const plan = j.plan ?? { daysPerWeek: 3, weekdays: [0, 2, 4] };
    const cs = await calendarSettings();
    const rows = await finishRows(shiftJourneyForward(await db.schedule.where('journeyId').equals(j.id).toArray(), from, plan, dateIn(Date.now(), cs.timeZone), Date.now(), (d) => isMarkedRest(d, cs)));
    await db.schedule.bulkPut(rows);
    return rows;
  },
  /**
   * Marks the scheduled entry a finished workout belongs to as completed (the one it was started
   * from, or the closest match within a day). A journey entry also gives the session its journey.
   * A workout stopped before half of its sets leaves the entry open, as it does for a journey.
   */
  async linkSession(s: WorkoutSession, scheduleId?: string): Promise<ScheduledWorkout | undefined> {
    if (!isCompleted(s)) return;
    const cs = await calendarSettings();
    const all = await db.schedule.toArray();
    const linked = all.find((e) => e.completedSessionId === s.id);
    if (linked) return linked;
    const picked = scheduleId ? all.find((e) => e.id === scheduleId && !e.deletedAt && e.status !== 'completed') : undefined;
    const e = picked ?? matchSession(all, s, cs.timeZone);
    if (!e) return;
    const now = Date.now();
    // What was planned, also for one that was not started from the calendar.
    const plan = s.plan ? undefined : await startPlanOf(e.id);
    if (plan) await db.sessions.update(s.id, { plan });
    await db.schedule.update(e.id, { status: 'completed', completedSessionId: s.id, updatedAt: now });
    if (e.journeyId && !s.journeyId) await db.sessions.update(s.id, { journeyId: e.journeyId, updatedAt: now });
    return e;
  },
  /** Takes the open entries of something that is being deleted off the calendar. Done and skipped ones stay as history. */
  async removeOpen(match: (e: ScheduledWorkout) => boolean, now = Date.now()) {
    const rows = await db.schedule.filter((e) => !e.deletedAt && e.status === 'planned' && match(e)).toArray();
    await db.schedule.bulkPut(rows.map((e) => ({ ...e, deletedAt: now, updatedAt: now })));
    return rows;
  },
  /** How many entries of a journey are still planned. */
  async countOpen(journeyId: string) {
    return db.schedule.filter((e) => !e.deletedAt && e.status === 'planned' && e.journeyId === journeyId).count();
  },
  /** Undo of removeOpen: puts back exactly what went at that moment. */
  async restoreOpen(match: (e: ScheduledWorkout) => boolean, deletedAt: number) {
    await db.schedule.filter((e) => e.deletedAt === deletedAt && match(e)).modify((e) => { delete e.deletedAt; e.updatedAt = Date.now(); });
  },
  /** A deleted session gives its entry back as planned. */
  async unlinkSession(sessionId: string) {
    const rows = await db.schedule.where('completedSessionId').equals(sessionId).toArray();
    await db.schedule.bulkPut(rows.map((e) => ({ ...e, status: 'planned' as const, completedSessionId: undefined, updatedAt: Date.now() })));
  },
};
