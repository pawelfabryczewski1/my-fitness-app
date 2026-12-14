import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../src/data/db';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { journeysRepo, sessionsRepo } from '../src/data/repositories';
import { scheduleRepo } from '../src/data/scheduleRepo';
import { createBackup, restoreBackup } from '../src/data/backup';
import { buildUpload } from '../src/data/calendarSync';
import { newEntry } from '../src/domain/calendar/schedule';
import { dateIn, zonedToUtc } from '../src/domain/calendar/time';
import type { WorkoutSession } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const session = (circuitId: string, startedAt: number, journeyId?: string): WorkoutSession => ({
  id: `s${startedAt}`, circuitId, journeyId, circuitSnapshot: { name: 'x', tags: [] } as never, startedAt, endedAt: startedAt + 60_000, activeDurationMs: 60_000,
  endedEarly: false, sets: [], createdAt: startedAt, updatedAt: startedAt,
});

describe('calendar data', () => {
  let workoutId = '';
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await ensureSeeded(db);
    await ensurePresetCircuits(db);
    workoutId = (await db.circuits.toArray()).find((c) => !c.deletedAt && !c.isDraft)!.id;
  });

  it('a finished workout marks its scheduled entry done and links the session', async () => {
    const e = newEntry({ workoutId, date: '2026-12-15', startTime: '18:00', durationMin: 30, timeZone: TZ });
    await scheduleRepo.add([e]);
    const s = session(workoutId, zonedToUtc('2026-12-16', '07:00', TZ)); // next morning still counts
    await sessionsRepo.save(s);
    const after = await db.schedule.get(e.id);
    expect(after?.status).toBe('completed');
    expect(after?.completedSessionId).toBe(s.id);
    // Deleting the session puts the entry back.
    await sessionsRepo.remove(s.id);
    expect((await db.schedule.get(e.id))?.status).toBe('planned');
  });

  it('a journey entry gives the session its journey, so journey progress counts it', async () => {
    const j = await journeysRepo.fromTemplate((await import('../src/domain/journey/journey')).JOURNEY_TEMPLATES[0]);
    const e = newEntry({ workoutId: j.workoutIds[0], journeyId: j.id, date: '2026-12-15', startTime: '18:00', durationMin: 30, timeZone: TZ });
    await scheduleRepo.add([e]);
    const s = session(j.workoutIds[0], zonedToUtc('2026-12-15', '18:05', TZ));
    await sessionsRepo.save(s, e.id);
    expect((await db.sessions.get(s.id))?.journeyId).toBe(j.id);
  });

  it('plans a journey, replaces the open plan when planned again, and keeps done days', async () => {
    const j = await journeysRepo.fromTemplate((await import('../src/domain/journey/journey')).JOURNEY_TEMPLATES[0]);
    const plan = { startDate: '2026-12-14', daysPerWeek: 3, weekdays: [0, 2, 4], startTime: '07:00', weeks: 4 };
    const first = await scheduleRepo.planJourney(j.id, plan);
    expect(first).toHaveLength(12);
    await scheduleRepo.setStatus(first[0].id, 'completed');
    await scheduleRepo.planJourney(j.id, { ...plan, startDate: '2026-12-15', weeks: 1 });
    const live = (await db.schedule.where('journeyId').equals(j.id).toArray()).filter((e) => !e.deletedAt);
    expect(live.filter((e) => e.status === 'completed')).toHaveLength(1);
    expect(live.filter((e) => e.status === 'planned')).toHaveLength(3);
    expect((await db.journeys.get(j.id))?.plan?.weeks).toBe(1);
  });

  it('backup carries the schedule', async () => {
    await scheduleRepo.add([newEntry({ workoutId, date: '2026-12-20', durationMin: 20, timeZone: TZ })]);
    const file = await createBackup();
    expect(file.schedule).toHaveLength(1);
    await db.schedule.clear();
    await restoreBackup(JSON.parse(JSON.stringify(file)));
    expect(await db.schedule.count()).toBe(1);
  });

  it('builds the feed upload with privacy and reminders', async () => {
    const now = Date.now();
    const today = dateIn(now, TZ);
    const e = { ...newEntry({ workoutId, date: today, startTime: '23:59', durationMin: 30, timeZone: TZ, reminderOffsets: [1] }) };
    await scheduleRepo.add([e]);
    await db.settings.update('settings', { calendarSync: { secret: 'x'.repeat(43), createdAt: now, push: true } });
    const name = (await db.circuits.get(workoutId))!.name;
    const full = await buildUpload(now);
    expect(full.ics).toContain(`UID:${e.id}@levelapp`);
    expect(full.ics).toContain(name.slice(0, 10));
    const late = zonedToUtc(today, '23:58', TZ) > now;
    expect(full.jobs.length).toBe(late ? 1 : 0);
    await db.settings.update('settings', { calendar: { timeZone: TZ, defaultTime: '18:00', defaultReminders: [60], feedPrivacy: 'minimal', muscleWarning: true } });
    const minimal = await buildUpload(now);
    expect(minimal.ics).toContain('SUMMARY:Workout');
    expect(minimal.ics).not.toContain(name.slice(0, 10));
  });
});
