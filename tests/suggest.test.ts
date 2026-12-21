import { describe, expect, it } from 'vitest';
import { quickWorkout, suggestToday, type SuggestInput } from '../src/domain/coach/suggest';
import { defaultProfile, type CoachProfile } from '../src/domain/coach/types';
import { createJourney } from '../src/domain/journey/journey';
import type { Circuit, Exercise, Journey, ScheduledWorkout, WorkoutSession } from '../src/domain/types';

const meta = { createdAt: 0, updatedAt: 0 };
const at = (d: string, h = 12) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd, h).getTime(); };
const exercise = (id: string, name: string, categoryKeys: string[]) => ({ ...meta, id, name, categoryKeys, equipmentKeys: [], primaryMuscles: [], secondaryMuscles: [] }) as unknown as Exercise;
const exMap = new Map([exercise('sq', 'Goblet Squat', ['quads', 'strength']), exercise('bp', 'Bench Press', ['chest', 'strength']), exercise('st', 'Hip Stretch', ['quads', 'stretches'])].map((e) => [e.id, e]));
const circuit = (id: string, ex: string, o: Partial<Circuit> = {}) => ({ ...meta, id, name: id, tags: [], isFavorite: false, getReadySec: 0, restBetweenBlocksSec: 0, blocks: [{ kind: 'main', exercises: [{ id: 'x', exerciseId: ex }] }], ...o }) as unknown as Circuit;
const LEGS = circuit('legs', 'sq'), CHEST = circuit('chest', 'bp'), MOB = circuit('mob', 'st');
const session = (c: Circuit, d: string, o: Partial<WorkoutSession> = {}): WorkoutSession => ({
  ...meta, id: `${c.id}-${d}`, circuitId: c.id, circuitSnapshot: c, startedAt: at(d), endedAt: at(d, 13), activeDurationMs: 1, endedEarly: false,
  sets: [{ circuitExerciseId: 'x', exerciseId: 'sq', blockIndex: 0, round: 1, status: 'completed' }], ...o,
});
const entry = (c: Circuit, date: string, o: Partial<ScheduledWorkout> = {}) => ({ ...meta, id: `e-${date}`, workoutId: c.id, date, status: 'planned', ...o }) as ScheduledWorkout;
const journey = (ids: string[], startDate: string, o: Partial<Journey> = {}): Journey => ({ ...createJourney({ name: 'Road', startDate, workoutIds: ids }), id: 'j', status: 'active', ...o });
const TODAY = '2026-12-16'; // Wednesday
type Opts = { circuits?: Circuit[]; journeys?: Journey[] } & Partial<Omit<SuggestInput, 'circuits' | 'journeys'>>;
const input = (o: Opts = {}): SuggestInput => ({
  today: TODAY, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: at(TODAY), schedule: [], sessions: [], exMap, ...o,
  circuits: new Map((o.circuits ?? [LEGS, CHEST, MOB]).map((c) => [c.id, c])), journeys: new Map((o.journeys ?? []).map((j) => [j.id, j])),
});
const run = (o: Opts = {}) => suggestToday(input(o));
const withMatch = (day: number): CoachProfile => ({ ...defaultProfile(), commitments: [{ id: 'm', day, kind: 'match', label: 'Match' }] });

describe('suggestion for today', () => {
  it('says nothing without a basis, after training, or with chest pain ticked', () => {
    expect(run()).toEqual([]);
    expect(run({ sessions: [session(CHEST, TODAY), session(LEGS, '2026-12-10')] })).toEqual([]);
    expect(run({ sessions: [session(LEGS, '2026-12-10')], profile: { ...defaultProfile(), screen: { answeredAt: 1, flags: ['chestPain'] } } })).toEqual([]);
  });
  it("today's calendar wins, with a warning when it repeats yesterday", () => {
    const [s] = run({ schedule: [entry(LEGS, TODAY)], sessions: [session(LEGS, '2026-12-15')] });
    expect(s).toMatchObject({ workoutId: 'legs', scheduleId: `e-${TODAY}`, reasons: [{ kind: 'planned' }, { kind: 'overlap', regions: ['quads'] }] });
  });
  it('a workout missed in the last days comes before the journey; older or done ones do not', () => {
    const journeys = [journey(['legs'], '2026-12-14')];
    expect(run({ journeys, schedule: [entry(CHEST, '2026-12-14')] })[0]).toMatchObject({ workoutId: 'chest', scheduleId: 'e-2026-12-14', reasons: [{ kind: 'missed', date: '2026-12-14' }] });
    expect(run({ journeys, schedule: [entry(CHEST, '2026-12-10')] })[0].workoutId).toBe('legs');
    expect(run({ journeys, schedule: [entry(CHEST, '2026-12-13')], sessions: [session(CHEST, '2026-12-14')] })[0].workoutId).toBe('legs');
  });
  it('journeys: behind plan first, and nothing from one that has not begun', () => {
    const on = journey(['chest'], '2026-12-14', { id: 'a', name: 'New' });
    const late = journey(['legs'], '2026-12-01', { id: 'b', name: 'Late' });
    const out = run({ journeys: [on, late] });
    expect(out.map((s) => s.journeyId)).toEqual(['b', 'a']);
    expect(out[0].reasons[0]).toMatchObject({ kind: 'behind', journey: 'Late' });
    expect(out[1].reasons[0]).toMatchObject({ kind: 'journey', done: 0 });
    expect(run({ journeys: [{ ...on, startDate: '2026-12-20' }, { ...late, status: 'paused' }] })).toEqual([]);
  });
  it('prefers other muscles than yesterday, and says so', () => {
    const out = run({ sessions: [session(LEGS, '2026-12-15'), session(CHEST, '2026-12-12')] });
    expect(out).toEqual([{ kind: 'workout', workoutId: 'chest', reasons: [{ kind: 'lastDone', days: 4 }, { kind: 'fresh', yesterday: ['quads'] }] }]);
  });
  it('suggests rest first when every option repeats yesterday, but keeps the options', () => {
    const out = run({ journeys: [journey(['legs'], '2026-12-14')], sessions: [session(LEGS, '2026-12-15', { circuitId: 'other' })] });
    expect(out.map((s) => s.kind)).toEqual(['rest', 'workout']);
    expect(out[0].reasons).toEqual([{ kind: 'overlap', regions: ['quads'] }]);
  });
  it('around a match and after a very hard day only easy workouts pass', () => {
    const sessions = [session(CHEST, '2026-12-10')];
    for (const [day, when] of [[2, 'today'], [3, 'tomorrow'], [1, 'yesterday']] as const) {
      expect(run({ sessions, profile: withMatch(day) })[0]).toEqual({ kind: 'rest', reasons: [{ kind: 'match', when }] });
    }
    expect(run({ sessions: [...sessions, session(MOB, '2026-12-11')], profile: withMatch(3) })[0].workoutId).toBe('mob');
    expect(run({ sessions: [...sessions, session(LEGS, '2026-12-15', { rpe: 9 })] })[0]).toEqual({ kind: 'rest', reasons: [{ kind: 'hardYesterday', rpe: 9 }] });
    // Yesterday's stretching is no reason to rest.
    expect(run({ journeys: [journey(['legs'], '2026-12-14')], sessions: [session(MOB, '2026-12-15', { rpe: 9 })] })[0]).toMatchObject({ kind: 'workout', workoutId: 'legs' });
  });
  it('ignores drafts, empty and deleted workouts', () => {
    const bad = [circuit('d', 'sq', { isDraft: true, isFavorite: true }), circuit('e', 'sq', { blocks: [], isFavorite: true }), circuit('g', 'sq', { deletedAt: 1, isFavorite: true })];
    expect(run({ circuits: bad })).toEqual([]);
    expect(run({ circuits: [...bad, circuit('f', 'sq', { isFavorite: true })] })).toEqual([{ kind: 'workout', workoutId: 'f', reasons: [{ kind: 'favourite' }] }]);
  });
});

describe('quick workout for the time you have', () => {
  const timed = (id: string, min: number, ex = 'sq', o: Partial<Circuit> = {}) => circuit(id, ex, { blocks: [{ kind: 'main', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, exercises: [{ id: 'x', exerciseId: ex, mode: 'time', durationSec: min * 60 }] }] as unknown as Circuit['blocks'], ...o });
  const pick = (circuits: Circuit[], minutes: number, o: Opts = {}, gear = new Set<string>()) => quickWorkout(input({ circuits, ...o }), minutes, gear)?.id;
  it('uses most of the time without going over', () => {
    const all = [timed('ten', 10), timed('twenty', 20), timed('forty', 40)];
    expect([10, 15, 30, 45].map((m) => pick(all, m))).toEqual(['ten', 'ten', 'twenty', 'forty']);
    expect(pick(all, 5)).toBeUndefined();
  });
  it('needs the equipment you have, and skips drafts', () => {
    const gear = new Map([...exMap, ['kb', { ...exMap.get('sq')!, id: 'kb', equipmentKeys: ['kettlebell'] }]]);
    const all = [timed('kettle', 20, 'kb'), timed('body', 15), timed('draft', 20, 'sq', { isDraft: true })];
    expect(pick(all, 20, { exMap: gear })).toBe('body');
    expect(pick(all, 20, { exMap: gear }, new Set(['kettlebell']))).toBe('kettle');
  });
  it('avoids repeating yesterday and hard work before a match, unless nothing else fits', () => {
    const legs = timed('legs', 20), chest = timed('chest', 15, 'bp'), mob = timed('mob', 10, 'st');
    const sessions = [session(legs, '2026-12-15')];
    expect(pick([legs, chest], 20, { sessions })).toBe('chest');
    expect(pick([legs], 20, { sessions })).toBe('legs');
    expect(pick([legs, chest, mob], 20, { profile: withMatch(3) })).toBe('mob');
  });
});
