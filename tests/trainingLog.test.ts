import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { sessionsRepo } from '../src/data/repositories';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { dayOverview, isRestDay, shownEntries } from '../src/domain/calendar/day';
import { calendarDefaults, newEntry, newSeries, planJourney, unplannedSessions } from '../src/domain/calendar/schedule';
import { zonedToUtc } from '../src/domain/calendar/time';
import { consistency } from '../src/domain/history/consistency';
import type { Circuit, Journey, SetLog, Settings, WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const TODAY = '2026-12-16'; // a Wednesday
const entry = (date: string, over: Partial<Parameters<typeof newEntry>[0]> = {}) => newEntry({ workoutId: 'w', date, startTime: '18:00', durationMin: 40, timeZone: TZ, ...over }, 0);
const set = (status: SetLog['status']): SetLog => ({ circuitExerciseId: 'x', exerciseId: 'e', blockIndex: 0, round: 1, status });
const session = (id: string, date: string, over: Partial<WorkoutSession> = {}): WorkoutSession => {
  const at = zonedToUtc(date, '19:30', TZ);
  return { id, circuitId: 'w', circuitSnapshot: { id: 'w', name: 'W', blocks: [], tags: [] } as unknown as Circuit, startedAt: at, endedAt: at + 1_800_000, activeDurationMs: 1_800_000, endedEarly: false, sets: [set('completed')], createdAt: at, updatedAt: at, ...over };
};
const stopped: Partial<WorkoutSession> = { endedEarly: true, sets: [set('completed'), set('skipped'), set('skipped')] };

describe('rest days', () => {
  it('knows marked days, weekly rest days and exceptions', () => {
    const cal = { restWeekdays: [6], restDates: { '2026-12-17': true, '2026-12-20': false } };
    expect(isRestDay('2026-12-17', cal)).toBe(true);
    expect(isRestDay('2026-12-20', cal)).toBe(false); // this Sunday is not
    expect(isRestDay('2026-12-27', cal)).toBe(true);
    expect(isRestDay('2026-12-27', cal, [entry('2026-12-27')])).toBe(false); // planned anyway
    expect(isRestDay('2026-12-18', cal)).toBe(false);
  });

  it('stay free when a series or a journey is planned', () => {
    const isRest = (d: string) => d === '2026-12-18';
    expect(newSeries({ workoutId: 'w', date: TODAY, durationMin: 30, timeZone: TZ }, { freq: 'daily', interval: 1, count: 4 }, 0, isRest).map((e) => e.date)).toEqual(['2026-12-16', '2026-12-17', '2026-12-19']);
    const rows = planJourney({ journey: { id: 'j', workoutIds: ['w'], perWeek: { w: 3 } } as unknown as Journey, plan: { startDate: TODAY, daysPerWeek: 3, weekdays: [0, 2, 4], weeks: 1 }, durationOf: () => 30, timeZone: TZ, reminderOffsets: [], isRest });
    expect(rows.map((e) => e.date)).toEqual(['2026-12-16', '2026-12-21', '2026-12-23']);
  });
});

describe('a day at a glance', () => {
  const none = calendarDefaults();
  it('counts planned, done and left, and is a rest day only when nothing else happens', () => {
    const done = { ...entry(TODAY), status: 'completed' as const };
    expect(dayOverview(TODAY, TODAY, [done, entry(TODAY), { ...entry(TODAY), status: 'skipped' }], [session('s', TODAY)], none))
      .toMatchObject({ status: 'partly', planned: 2, done: 2, left: 1, leftMin: 40, plannedMin: 80, trainedMin: 70 });
    const rest = { ...none, restDates: { [TODAY]: true } };
    expect(dayOverview(TODAY, TODAY, [], [], rest).status).toBe('rest');
    expect(dayOverview(TODAY, TODAY, [], [session('s', TODAY)], rest).status).toBe('done');
    expect(dayOverview(TODAY, TODAY, [], [session('s', TODAY, stopped)], none)).toMatchObject({ status: 'free', done: 0, trainedMin: 30 });
    expect(dayOverview('2026-12-15', TODAY, [entry('2026-12-15')], [], none).status).toBe('missed');
    expect(dayOverview('2026-12-15', TODAY, [], [], { ...none, restWeekdays: [1] }).status).toBe('rest');
  });

  it('shows a finished workout on the day it was done, as History does', () => {
    const e = { ...entry('2026-12-15'), status: 'completed' as const, completedSessionId: 's' };
    expect(shownEntries([e], [session('s', TODAY)], TZ)[0]).toMatchObject({ id: e.id, date: TODAY, startTime: '19:30', durationMin: 30 });
    expect(e.date).toBe('2026-12-15');
  });
});

describe('training consistency', () => {
  const at = (sessions: WorkoutSession[], isRest?: (d: string) => boolean) => consistency(sessions, { today: TODAY, timeZone: TZ, isRest });
  it('counts weeks, months, time and frequency from completed workouts', () => {
    const c = at([session('a', '2026-12-15'), session('b', '2026-12-14'), session('c', '2026-12-08'), session('d', '2026-11-30'), session('e', '2026-12-16', stopped)]);
    expect(c.week).toEqual({ workouts: 2, minutes: 90 });
    expect(c.month).toEqual({ workouts: 3, minutes: 120 });
    expect(c.total).toEqual({ workouts: 4, minutes: 150 });
    expect(c.streak).toBe(3);
    expect(c.perWeek).toBe(1.6); // 4 workouts in the 17 days since the first one
    expect(at([])).toMatchObject({ streak: 0, perWeek: 0, total: { workouts: 0, minutes: 0 } });
  });

  it('a week of rest days does not break the streak; an empty week does', () => {
    const list = [session('a', '2026-12-15'), session('b', '2026-12-01')];
    expect(at(list).streak).toBe(1);
    expect(at(list, (d) => d >= '2026-12-07' && d <= '2026-12-13').streak).toBe(2);
    expect(at(list, (d) => d >= '2026-12-07' && d <= '2026-12-12').streak).toBe(1);
  });
});

describe('calendar and history share one record', () => {
  beforeEach(async () => {
    await Promise.all([db.schedule.clear(), db.sessions.clear(), db.settings.clear()]);
    await db.settings.put({ id: 'settings', calendar: calendarDefaults() } as Settings);
  });
  const restDates = async () => (await db.settings.get('settings'))?.calendar?.restDates ?? {};

  it('moving a workout keeps one row, and the finished one one session', async () => {
    const e = entry(TODAY);
    await scheduleRepo.add([e]);
    await scheduleRepo.move(e.id, '2026-12-17');
    await scheduleRepo.edit((await db.schedule.get(e.id))!, { date: TODAY, durationMin: 55 }, 'this');
    expect(await db.schedule.toArray()).toMatchObject([{ id: e.id, date: TODAY, durationMin: 55, status: 'planned' }]);
    const s = session('s', TODAY);
    await sessionsRepo.save(s, e.id);
    await sessionsRepo.save(s, e.id);
    expect(await db.schedule.get(e.id)).toMatchObject({ status: 'completed', completedSessionId: 's' });
    expect(unplannedSessions(await db.sessions.toArray(), await db.schedule.toArray())).toEqual([]);
    expect(await scheduleRepo.move(e.id, '2026-12-20')).toBeUndefined(); // done stays where it was done
  });

  it('a second workout does not take over a finished entry; one stopped early leaves it open', async () => {
    const e = entry(TODAY);
    await scheduleRepo.add([e]);
    await sessionsRepo.save(session('early', TODAY, stopped), e.id);
    expect((await db.schedule.get(e.id))?.status).toBe('planned');
    await sessionsRepo.save(session('one', TODAY), e.id);
    await sessionsRepo.save(session('two', TODAY), e.id);
    expect((await db.schedule.get(e.id))?.completedSessionId).toBe('one');
    expect(unplannedSessions(await db.sessions.toArray(), await db.schedule.toArray()).map((s) => s.id).sort()).toEqual(['early', 'two']);
  });

  it('marking a rest day moves or skips what was planned; planning on it clears the mark', async () => {
    const e = entry(TODAY);
    await scheduleRepo.add([e]);
    await scheduleRepo.markRest('2026-12-17', { open: 'move' });
    await scheduleRepo.markRest(TODAY, { open: 'move' });
    expect((await db.schedule.get(e.id))?.date).toBe('2026-12-18'); // the 17th is a rest day too
    await scheduleRepo.move(e.id, TODAY);
    expect(await restDates()).toEqual({ '2026-12-17': true });
    await scheduleRepo.markRest(TODAY, { open: 'skip', every: true });
    expect((await db.schedule.get(e.id))?.status).toBe('skipped');
    const cal = (await db.settings.get('settings'))!.calendar!;
    expect(cal.restWeekdays).toEqual([2]);
    expect(isRestDay('2026-12-23', cal)).toBe(true);
    await scheduleRepo.unmarkRest('2026-12-23');
    expect(isRestDay('2026-12-23', (await db.settings.get('settings'))!.calendar!)).toBe(false);
    expect(isRestDay('2026-12-30', (await db.settings.get('settings'))!.calendar!)).toBe(true);
  });

  it('a skipped workout moved to another day is planned again, and can change its journey', async () => {
    const e = entry(TODAY, { journeyId: 'j' });
    await scheduleRepo.add([{ ...e, status: 'skipped', journeySlot: 2 }]);
    await scheduleRepo.edit((await db.schedule.get(e.id))!, { date: '2026-12-18', journeyId: null }, 'this');
    const after = await db.schedule.get(e.id);
    expect(after).toMatchObject({ status: 'planned', date: '2026-12-18' });
    expect([after?.journeyId, after?.journeySlot]).toEqual([undefined, undefined]);
  });
});
