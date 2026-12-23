import { describe, expect, it } from 'vitest';
import { dateIn, diffDays, monthCells, plusDays, timeIn, weekdayOf, zonedToUtc } from '../src/domain/calendar/time';
import { describe as describeRule, expand, parseRRule, toRRule } from '../src/domain/calendar/recurrence';
import {
  backToBack, displayStatus, editEntries, matchSession, newEntry, newSeries, planJourney, quietEnd, reminderTimes, removeEntries,
  shiftJourneyForward, trainingDays, unplannedSessions, weeklySequence, EVENING_BEFORE,
} from '../src/domain/calendar/schedule';
import { buildIcs, escapeText, fold, toIcsEvent } from '../src/domain/calendar/ics';
import { createJourney } from '../src/domain/journey/journey';
import type { ScheduledWorkout } from '../src/domain/types';

const TZ = 'Europe/Warsaw';
const entry = (p: Partial<Parameters<typeof newEntry>[0]> = {}) =>
  newEntry({ workoutId: 'w1', date: '2026-12-15', startTime: '18:00', durationMin: 30, timeZone: TZ, ...p }, 1);

describe('time zones and DST', () => {
  it('converts Warsaw wall time to UTC in winter and summer', () => {
    expect(new Date(zonedToUtc('2026-12-15', '18:00', TZ)).toISOString()).toBe('2026-12-15T17:00:00.000Z');
    expect(new Date(zonedToUtc('2026-07-15', '18:00', TZ)).toISOString()).toBe('2026-07-15T16:00:00.000Z');
  });
  it('keeps 07:00 at 07:00 on both sides of a DST change', () => {
    for (const d of ['2027-03-27', '2027-03-28', '2027-03-29', '2026-10-24', '2026-10-25', '2026-10-26']) {
      const u = zonedToUtc(d, '07:00', TZ);
      expect(dateIn(u, TZ)).toBe(d);
      expect(timeIn(u, TZ)).toBe('07:00');
    }
  });
  it('moves a time inside the spring gap forward; takes the first of a repeated hour', () => {
    expect(timeIn(zonedToUtc('2027-03-28', '02:30', TZ), TZ)).toBe('03:30');
    expect(new Date(zonedToUtc('2026-10-25', '02:30', TZ)).toISOString()).toBe('2026-10-25T00:30:00.000Z');
  });
  it('works in other zones', () => {
    expect(new Date(zonedToUtc('2026-12-15', '09:00', 'America/New_York')).toISOString()).toBe('2026-12-15T14:00:00.000Z');
  });
  it('plain date maths', () => {
    expect(plusDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(diffDays('2027-03-27', '2027-03-29')).toBe(2);
    expect(weekdayOf('2026-12-14')).toBe(0); // Monday
    const cells = monthCells('2026-12-15');
    expect(cells[0]).toBe('2026-11-30');
    expect(cells).toHaveLength(42);
  });
});

describe('recurrence', () => {
  it('weekdays with a count', () => {
    const r = { freq: 'weekly' as const, interval: 1, byDay: [0, 2, 4], count: 5 };
    expect(toRRule(r)).toBe('FREQ=WEEKLY;BYDAY=MO,WE,FR;COUNT=5');
    expect(expand('2026-12-15', r)).toEqual(['2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23', '2026-12-25']);
    expect(parseRRule(toRRule(r))).toEqual(r);
  });
  it('every N days until a date', () => {
    const r = { freq: 'daily' as const, interval: 3, until: '2026-12-25' };
    expect(toRRule(r)).toBe('FREQ=DAILY;INTERVAL=3;UNTIL=20261225');
    expect(expand('2026-12-15', r)).toEqual(['2026-12-15', '2026-12-18', '2026-12-21', '2026-12-24']);
  });
  it('weekly on the start day, every 2 weeks', () => {
    expect(expand('2026-12-15', { freq: 'weekly', interval: 2, count: 3 })).toEqual(['2026-12-15', '2026-12-29', '2027-01-12']);
  });
  it('is capped and described', () => {
    expect(expand('2026-01-01', { freq: 'daily', interval: 1 }).length).toBe(366);
    expect(describeRule({ freq: 'weekly', interval: 1, byDay: [4, 0], count: 6 })).toBe('Every Mon, Fri · 6 times');
  });
  it('a series keeps 18:00 local across the March change', () => {
    const rows = newSeries({ workoutId: 'w', date: '2027-03-26', startTime: '18:00', durationMin: 30, timeZone: TZ }, { freq: 'daily', interval: 1, count: 4 });
    expect(rows.map((r) => timeIn(r.startUtc!, TZ))).toEqual(['18:00', '18:00', '18:00', '18:00']);
    expect(new Set(rows.map((r) => r.seriesId)).size).toBe(1);
  });
});

describe('status, edits and removal', () => {
  it('planned turns missed once the day has passed', () => {
    const e = entry();
    expect(displayStatus(e, '2026-12-15')).toBe('planned');
    expect(displayStatus(e, '2026-12-16')).toBe('missed');
    expect(displayStatus({ ...e, status: 'completed' }, '2026-12-20')).toBe('completed');
  });
  const series = () => newSeries({ workoutId: 'w', date: '2026-12-14', startTime: '07:00', durationMin: 30, timeZone: TZ }, { freq: 'daily', interval: 1, count: 5 }, 1);
  it('this event: only that day, and it leaves the rule', () => {
    const s = series();
    const out = editEntries(s, s[2], { date: '2026-12-20', startTime: '19:00' }, 'this', 2);
    expect(out).toHaveLength(1);
    expect(out[0].date).toBe('2026-12-20');
    expect(timeIn(out[0].startUtc!, TZ)).toBe('19:00');
    expect(out[0].recurrenceRule).toBeUndefined();
  });
  it('this and following: splits off a new series; done days are untouched', () => {
    const s = series();
    s[3] = { ...s[3], status: 'completed' };
    const out = editEntries(s, s[2], { startTime: '08:00' }, 'following', 2);
    expect(out.map((e) => e.date)).toEqual(['2026-12-16', '2026-12-18']);
    expect(out[0].seriesId).not.toBe(s[0].seriesId);
    expect(out.every((e) => timeIn(e.startUtc!, TZ) === '08:00')).toBe(true);
  });
  it('all: moves every open day by the same number of days', () => {
    const s = series();
    const out = editEntries(s, s[1], { date: '2026-12-16' }, 'all', 2);
    expect(out.map((e) => e.date)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
  });
  it('remove following keeps earlier and completed days', () => {
    const s = series();
    s[4] = { ...s[4], status: 'completed' };
    expect(removeEntries(s, s[2], 'following', 3).map((e) => e.date)).toEqual(['2026-12-16', '2026-12-17']);
  });
});

describe('completion linking', () => {
  const at = (d: string, t: string) => zonedToUtc(d, t, TZ);
  it('links to the same workout within a day, closest first, journey first', () => {
    const a = entry({ date: '2026-12-14' });
    const b = entry({ date: '2026-12-15' });
    const c = entry({ date: '2026-12-16', journeyId: 'j1' });
    const s = { id: 's1', circuitId: 'w1', startedAt: at('2026-12-15', '18:30') };
    expect(matchSession([a, b, c], s, TZ)?.id).toBe(b.id);
    expect(matchSession([a, b, c], { ...s, journeyId: 'j1' }, TZ)?.id).toBe(c.id);
    expect(matchSession([a], { ...s, startedAt: at('2026-12-16', '10:00') }, TZ)).toBeUndefined();
    expect(matchSession([b], { ...s, circuitId: 'other' }, TZ)).toBeUndefined();
    expect(matchSession([{ ...b, status: 'completed' }], s, TZ)).toBeUndefined();
  });
  it('sessions without an entry are unplanned', () => {
    const e = { ...entry(), status: 'completed' as const, completedSessionId: 's1' };
    expect(unplannedSessions([{ id: 's1' }, { id: 's2' }], [e]).map((s) => s.id)).toEqual(['s2']);
  });
});

describe('journey planning', () => {
  const j = createJourney({ id: 'j1', workoutIds: ['a', 'b', 'c'], perWeek: { a: 2 } });
  it('round-robin order with weekly counts', () => {
    expect(weeklySequence(j)).toEqual(['a', 'b', 'c', 'a']);
  });
  it('fills extra training days far from the preferred ones', () => {
    const d = trainingDays({ daysPerWeek: 3, weekdays: [0] });
    expect(d).toHaveLength(3);
    expect(d[0]).toBe(0);
    expect(trainingDays({ daysPerWeek: 2, weekdays: [0, 2, 4] })).toEqual([0, 2]);
  });
  it('lays out the plan on training days only, in order', () => {
    const rows = planJourney({ journey: j, plan: { startDate: '2026-12-14', daysPerWeek: 4, weekdays: [0, 1, 3, 5], startTime: '07:00', weeks: 2 }, durationOf: () => 25, timeZone: TZ, reminderOffsets: [60] });
    expect(rows).toHaveLength(8);
    expect(rows.map((r) => r.workoutId)).toEqual(['a', 'b', 'c', 'a', 'a', 'b', 'c', 'a']);
    expect(rows.map((r) => r.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-19', '2026-12-21', '2026-12-22', '2026-12-24', '2026-12-26']);
    expect(rows.every((r) => r.journeyId === 'j1' && r.durationMin === 25)).toBe(true);
    expect(rows.map((r) => r.journeySlot)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('shifts the rest of the plan forward from today, skipping done days', () => {
    const plan = { startDate: '2026-12-14', daysPerWeek: 3, weekdays: [0, 2, 4], weeks: 2 };
    const rows = planJourney({ journey: j, plan, durationOf: () => 20, timeZone: TZ, reminderOffsets: [] });
    // Mon 14 done, Wed 16 missed; today is Thu 17.
    rows[0] = { ...rows[0], status: 'completed' };
    const moved = shiftJourneyForward(rows, rows[1], plan, '2026-12-17');
    expect(moved.map((r) => r.journeySlot)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(moved.map((r) => r.date)).toEqual(['2026-12-18', '2026-12-21', '2026-12-23', '2026-12-25', '2026-12-28', '2026-12-30', '2027-01-01']);
  });
  it('shifts from a workout that was just skipped, before or on its day', () => {
    const plan = { startDate: '2026-12-14', daysPerWeek: 3, weekdays: [0, 2, 4], weeks: 1 };
    const rows = planJourney({ journey: j, plan, durationOf: () => 20, timeZone: TZ, reminderOffsets: [] });
    rows[0] = { ...rows[0], status: 'skipped' }; // an older skip keeps its day
    rows[1] = { ...rows[1], status: 'skipped' }; // Wed 16, skipped just now
    for (const today of ['2026-12-15', '2026-12-16']) {
      const moved = shiftJourneyForward(rows, rows[1], plan, today);
      expect(moved.map((r) => [r.journeySlot, r.date, r.status])).toEqual([[2, '2026-12-18', 'planned'], [3, '2026-12-21', 'planned'], [4, '2026-12-23', 'planned']]);
    }
  });
  it('warns about the same region on back-to-back days', () => {
    const r: Record<string, string[]> = { a: ['legs', 'core'], b: ['legs'], c: ['arms'] };
    const rows = [entry({ workoutId: 'a', date: '2026-12-14' }), entry({ workoutId: 'b', date: '2026-12-15' }), entry({ workoutId: 'c', date: '2026-12-16' })];
    const w = backToBack(rows, (id) => r[id]);
    expect(w).toHaveLength(1);
    expect(w[0].regions).toEqual(['legs']);
  });
});

describe('reminders', () => {
  it('minutes before, evening before, and past ones dropped', () => {
    const e: ScheduledWorkout = { ...entry({ date: '2026-12-15', startTime: '18:00' }), reminderOffsets: [60, 15, EVENING_BEFORE] };
    const times = reminderTimes(e, undefined, 0).map((x) => new Date(x).toISOString());
    expect(times).toEqual(['2026-12-14T19:00:00.000Z', '2026-12-15T16:00:00.000Z', '2026-12-15T16:45:00.000Z']);
    expect(reminderTimes(e, undefined, zonedToUtc('2026-12-15', '17:30', TZ))).toHaveLength(1);
  });
  it('quiet hours delay a reminder to their end, or skip it if the workout starts first', () => {
    const q = { start: '22:00', end: '07:00' };
    expect(quietEnd(zonedToUtc('2026-12-15', '23:00', TZ), q, TZ)).toBe(zonedToUtc('2026-12-16', '07:00', TZ));
    expect(quietEnd(zonedToUtc('2026-12-16', '06:00', TZ), q, TZ)).toBe(zonedToUtc('2026-12-16', '07:00', TZ));
    expect(quietEnd(zonedToUtc('2026-12-16', '12:00', TZ), q, TZ)).toBeNull();
    const early: ScheduledWorkout = { ...entry({ date: '2026-12-16', startTime: '07:30' }), reminderOffsets: [60] };
    expect(reminderTimes(early, q, 0).map((x) => timeIn(x, TZ))).toEqual(['07:00']);
    const veryEarly: ScheduledWorkout = { ...entry({ date: '2026-12-16', startTime: '06:30' }), reminderOffsets: [60] };
    expect(reminderTimes(veryEarly, q, 0)).toEqual([]);
  });
  it('anytime entries remind relative to 09:00', () => {
    const e: ScheduledWorkout = { ...entry({ startTime: undefined }), reminderOffsets: [60] };
    expect(reminderTimes(e, undefined, 0).map((x) => timeIn(x, TZ))).toEqual(['08:00']);
  });
});

describe('ics', () => {
  it('escapes and folds per RFC 5545', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const long = `DESCRIPTION:${'ż'.repeat(60)}`;
    const folded = fold(long);
    for (const line of folded.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe(long);
  });
  it('builds timed and all-day events with alarms and privacy', () => {
    const e: ScheduledWorkout = { ...entry(), reminderOffsets: [60] };
    const ctx = { workoutName: 'FULL-01', journeyName: 'Road to Splits', exerciseNames: ['Squat', 'Push-up'], url: 'https://x.test/calendar?open=1', privacy: 'full' as const };
    const ics = buildIcs([toIcsEvent(e, ctx), toIcsEvent({ ...entry({ startTime: undefined, date: '2026-12-16' }) }, ctx)], { name: 'LevelApp', now: 0 });
    expect(ics).toContain('DTSTART:20261215T170000Z');
    expect(ics).toContain('DTEND:20261215T173000Z');
    expect(ics).toContain('SUMMARY:LevelApp – FULL-01');
    expect(ics).toContain('TRIGGER;VALUE=DATE-TIME:20261215T160000Z');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261216');
    expect(ics).toContain('DTEND;VALUE=DATE:20261217');
    expect(ics).toContain(`UID:${e.id}@levelapp`);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    const minimal = buildIcs([toIcsEvent(e, { ...ctx, privacy: 'minimal' })], { name: 'LevelApp', now: 0 });
    expect(minimal).toContain('SUMMARY:Workout');
    expect(minimal).not.toContain('FULL-01');
    expect(minimal).not.toContain('Squat');
  });
});
