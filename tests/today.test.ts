import { describe, expect, it } from 'vitest';
import type { SuggestInput } from '../src/domain/coach/suggest';
import { TODAY_STYLES, todayStyleOf } from '../src/domain/today/style';
import { beatPaths, focusOf, headlineSize, poseOf, shortWorkouts } from '../src/domain/today/today';
import type { Circuit, Exercise, ScheduledWorkout, WorkoutSession } from '../src/domain/types';
import { LOOKS, PAINT } from '../src/features/today/styles/looks';
import { AA, checkTheme, contrast } from '../src/theme/contrast';
import { t } from '../src/i18n/en';

const meta = { createdAt: 0, updatedAt: 0 };
const TODAY = '2026-12-16';
const at = (d: string, h = 12) => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd, h).getTime(); };
const exercise = (id: string, categoryKeys: string[], equipmentKeys: string[] = []) => ({ ...meta, id, name: id, categoryKeys, equipmentKeys, primaryMuscles: [], secondaryMuscles: [] }) as unknown as Exercise;
const exMap = new Map([exercise('sq', ['quads', 'strength']), exercise('bar', ['chest', 'strength'], ['barbell']), exercise('st', ['quads', 'stretches'])].map((e) => [e.id, e]));
/** One exercise, so many minutes of work. */
const circuit = (id: string, min: number, o: Partial<Circuit> = {}, ex = 'sq') => ({
  ...meta, id, name: id, tags: [], isFavorite: false, getReadySec: 0, restBetweenBlocksSec: 0,
  blocks: [{ id: 'b', kind: 'main', rounds: 1, restBetweenExercisesSec: 0, restBetweenRoundsSec: 0, exercises: [{ id: 'x', exerciseId: ex, mode: 'time', durationSec: min * 60, splitSides: false }] }], ...o,
}) as unknown as Circuit;
const entry = (c: Circuit, o: Partial<ScheduledWorkout> = {}) => ({ ...meta, id: `e-${c.id}`, workoutId: c.id, date: TODAY, status: 'planned', ...o }) as ScheduledWorkout;
const input = (circuits: Circuit[], o: Partial<SuggestInput> = {}): SuggestInput => ({
  today: TODAY, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, now: at(TODAY), schedule: [], sessions: [] as WorkoutSession[], exMap, journeys: new Map(), circuits: new Map(circuits.map((c) => [c.id, c])), ...o,
});
const A = circuit('a', 30), B = circuit('b', 30);

describe('Today page style', () => {
  it('is Standard until another one is chosen', () => {
    expect(todayStyleOf(undefined)).toBe('standard');
    expect(todayStyleOf('something newer')).toBe('standard');
    expect(todayStyleOf('deck')).toBe('deck');
    for (const s of TODAY_STYLES) expect(t.todayStyles.names[s] && t.todayStyles.help[s]).toBeTruthy();
  });
  it('text is readable in every style (WCAG AA)', () => {
    for (const [name, { tokens }] of Object.entries(LOOKS)) {
      const need = /^(text|muted|accent) on (bg|surface|surface2)$/;
      expect(checkTheme(tokens).filter((c) => need.test(c.label) && !c.ok).map((c) => `${name}: ${c.label} ${c.ratio.toFixed(2)}`)).toEqual([]);
    }
    for (const [ground, ink] of Object.values(PAINT)) expect(contrast(ground, ink), ground).toBeGreaterThanOrEqual(AA);
  });
});

describe('the one thing for today', () => {
  it('is the earliest planned workout, even after another one is done', () => {
    const schedule = [entry(A, { startTime: '18:30' }), entry(B, { startTime: '07:00' })];
    expect(focusOf(input([A, B], { schedule }), { done: true, rest: false })).toMatchObject({ kind: 'workout', workoutId: 'b', scheduleId: 'e-b' });
  });
  it('passes over deleted workouts and entries', () => {
    const gone = { ...B, deletedAt: 1 } as Circuit;
    expect(focusOf(input([A, gone], { schedule: [entry(gone), entry(A, { deletedAt: 1 })] }), { done: false, rest: false })).toEqual({ kind: 'free' });
  });
  it('then what you did, your rest day, or nothing', () => {
    expect(focusOf(input([A]), { done: true, rest: true })).toEqual({ kind: 'done' });
    expect(focusOf(input([A]), { done: false, rest: true })).toEqual({ kind: 'rest' });
    expect(focusOf(input([A]), { done: false, rest: false })).toEqual({ kind: 'free' });
  });
});

describe('short workouts', () => {
  const names = (cs: Circuit[], hour = 10, skip?: string) => shortWorkouts(input(cs), new Set(), hour, skip).map((x) => x.c.id);
  it('offers one of each length, shortest first, and nothing long', () => {
    expect(names([circuit('long', 30), circuit('s15', 15), circuit('s5', 5), circuit('s10', 10), circuit('t5', 5)])).toEqual(['s5', 's10', 's15']);
  });
  it('prefers favourites and leaves out the one already on the page', () => {
    const cs = [circuit('s5', 5), circuit('t5', 5, { isFavorite: true })];
    expect(names(cs)).toEqual(['t5']);
    expect(names(cs, 10, 't5')).toEqual(['s5']);
  });
  it('needs your equipment and suits the hour', () => {
    expect(names([circuit('bar', 5, {}, 'bar')])).toEqual([]);
    const morning = circuit('up', 5, { tags: ['After getting up'] }), bed = circuit('bed', 10, { tags: ['Before bed'] }), game = circuit('game', 15, { tags: ['Football'] });
    expect(names([morning, bed, game], 7)).toEqual(['up']);
    expect(names([morning, bed, game], 21)).toEqual(['bed']);
  });
});

describe('drawing', () => {
  it('a workout always gets the same person', () => {
    expect(poseOf(A, exMap)).toBe(poseOf({ ...A }, exMap));
    expect(poseOf(undefined, exMap)).toBe('knee');
  });
  it('the heartbeat is flat on days without training and taller after longer ones', () => {
    const days = (m: number[]) => m.map((minutes) => ({ minutes }));
    const peaks = (p: string) => p.match(/L/g)?.length ?? 0;
    expect(peaks(beatPaths(days([0, 0, 0, 0, 0, 0, 0])).past)).toBe(1); // only the climb to the dot
    expect(peaks(beatPaths(days([0, 30, 0, 0, 0, 0, 0])).past)).toBe(5);
    expect(peaks(beatPaths(days([0, 0, 0, 0, 20, 0, 20])).future)).toBe(8);
  });
  it('headlines shrink for long words and long names', () => {
    expect(headlineSize('Rest day', 0.2)).toBe(0.2);
    expect(headlineSize('Conditioning', 0.2)).toBeLessThan(0.2);
    expect(headlineSize('Hip Flexors, Hamstrings & Front Split', 0.12)).toBeLessThan(headlineSize('Jump Power', 0.12));
  });
});
