import { db } from './db';
import type { JourneyPlan, ScheduledWorkout, ScheduleStatus, WorkoutSession } from '../domain/types';
import {
  calendarDefaults, editEntries, live, matchSession, planJourney, placed, removeEntries, shiftJourneyForward, type EditScope, type EntryPatch,
} from '../domain/calendar/schedule';
import { dateIn } from '../domain/calendar/time';
import { summarizeCircuit } from '../domain/summary/summary';
import { programmeOf } from '../domain/journey/programmes';
import { perWeekOnDate } from '../domain/journey/programme';

export async function calendarSettings() {
  return calendarDefaults((await db.settings.get('settings'))?.calendar);
}

/** Planned length of a workout in whole minutes (at least 5). */
export async function workoutMinutes(workoutId: string): Promise<number> {
  const c = await db.circuits.get(workoutId);
  if (!c) return 30;
  const exercises = new Map((await db.exercises.bulkGet(c.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId)))).filter(Boolean).map((e) => [e!.id, e!]));
  return Math.max(5, Math.round(summarizeCircuit(c, (id) => exercises.get(id)).totalSec / 60) + Math.round(c.getReadySec / 60));
}

export const scheduleRepo = {
  async add(rows: ScheduledWorkout[]) { await db.schedule.bulkPut(rows); },
  async put(rows: ScheduledWorkout[]) { await db.schedule.bulkPut(rows); },
  async edit(target: ScheduledWorkout, patch: EntryPatch, scope: EditScope) {
    const all = await db.schedule.toArray();
    const rows = editEntries(all, target, patch, scope);
    await db.schedule.bulkPut(rows);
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
    if (!e || e.date === date) return;
    await db.schedule.put(placed({ ...e, date, recurrenceRule: undefined, updatedAt: Date.now() }));
    return e;
  },
  async setStatus(id: string, status: ScheduleStatus) {
    await db.schedule.update(id, { status, updatedAt: Date.now() });
  },
  /** "Plan this journey": replaces the journey's open future entries with a fresh layout. */
  async planJourney(journeyId: string, plan: JourneyPlan) {
    const j = await db.journeys.get(journeyId);
    if (!j) return [];
    const cs = await calendarSettings();
    const liveIds = new Set((await db.circuits.toArray()).filter((c) => !c.deletedAt && !c.isDraft).map((c) => c.id));
    const minutes = new Map<string, number>();
    for (const id of j.workoutIds) if (liveIds.has(id)) minutes.set(id, await workoutMinutes(id));
    const p = programmeOf(j);
    const perWeekOn = p ? perWeekOnDate(p, j, (await db.circuits.bulkGet(j.workoutIds)).filter((c): c is NonNullable<typeof c> => !!c)) : undefined;
    const rows = planJourney({ journey: j, plan, durationOf: (id) => minutes.get(id) ?? 30, liveIds, timeZone: cs.timeZone, reminderOffsets: cs.defaultReminders, perWeekOn });
    const now = Date.now();
    await db.transaction('rw', [db.schedule, db.journeys], async () => {
      const old = live(await db.schedule.where('journeyId').equals(journeyId).toArray()).filter((e) => e.status === 'planned' && e.date >= plan.startDate);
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
    const rows = shiftJourneyForward(await db.schedule.where('journeyId').equals(j.id).toArray(), from, plan, dateIn(Date.now(), cs.timeZone));
    await db.schedule.bulkPut(rows);
    return rows;
  },
  /**
   * Marks the scheduled entry a finished workout belongs to as completed (the one it was started
   * from, or the closest match within a day). A journey entry also gives the session its journey.
   */
  async linkSession(s: WorkoutSession, scheduleId?: string): Promise<ScheduledWorkout | undefined> {
    const cs = await calendarSettings();
    const all = await db.schedule.toArray();
    const picked = scheduleId ? all.find((e) => e.id === scheduleId && !e.deletedAt) : undefined;
    const e = picked ?? matchSession(all, s, cs.timeZone);
    if (!e) return;
    const now = Date.now();
    await db.schedule.update(e.id, { status: 'completed', completedSessionId: s.id, updatedAt: now });
    if (e.journeyId && !s.journeyId) await db.sessions.update(s.id, { journeyId: e.journeyId, updatedAt: now });
    return e;
  },
  /** A deleted session gives its entry back as planned. */
  async unlinkSession(sessionId: string) {
    const rows = await db.schedule.where('completedSessionId').equals(sessionId).toArray();
    await db.schedule.bulkPut(rows.map((e) => ({ ...e, status: 'planned' as const, completedSessionId: undefined, updatedAt: Date.now() })));
  },
};
