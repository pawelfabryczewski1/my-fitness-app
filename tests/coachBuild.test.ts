import { describe, expect, it } from 'vitest';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { EQUIPMENT_SEEDS } from '../src/data/seed/taxonomy';
import { areaFit, buildWorkout, type Built } from '../src/domain/coach/compose';
import { addExercises, alternatives, patchExercise, removeExercise, sessionExercises, sessionMinutes, swapExercise, withReps } from '../src/domain/coach/edit';
import { exerciseMatcher, sessionToCircuit, trainingSessions } from '../src/domain/coach/plan';
import { isUnderstood, parseRequest } from '../src/domain/coach/request';
import { KIND_INTENSITY, weekPlan, type BusyDay, type WeekOptions } from '../src/domain/coach/rules';
import { defaultProfile, type CoachProfile, type PlanSession } from '../src/domain/coach/types';
import type { Exercise } from '../src/domain/types';

const LIB: Exercise[] = EXERCISE_SEEDS.map((s) => ({ ...s, createdAt: 0, updatedAt: 0, isFavorite: false }));
const ALL = new Set(EQUIPMENT_SEEDS.map((e) => e.key));
const match = exerciseMatcher(LIB);
const profile = (p: Partial<CoachProfile> = {}): CoachProfile => ({ ...defaultProfile(), monthsTraining: 12, screen: { answeredAt: 0, flags: [] }, ...p });
const build = (text: string, o: { profile?: Partial<CoachProfile>; available?: Set<string>; seed?: string; recent?: Set<string> } = {}): Built =>
  buildWorkout({ library: LIB, available: o.available ?? ALL, profile: profile(o.profile), request: parseRequest(text), seed: o.seed ?? 'a', recent: o.recent });
const main = (b: Built) => b.plan.sessions[0].blocks.filter((x) => x.name === 'main' || x.name === 'conditioning').flatMap((x) => x.exercises).map((x) => match(x)!);
const everything = (b: Built) => sessionExercises(b.plan.sessions[0]).map((x) => match(x)!);
const cautions = (b: Built) => b.why.filter((w) => w.caution).map((w) => w.text).join(' ');

describe('reading a workout in words', () => {
  it('reads the examples of the brief', () => {
    expect(parseRequest('Create a 20-minute hip mobility session.')).toMatchObject({ minutes: 20, theme: 'mobility', areas: ['hips'] });
    expect(parseRequest('Create an advanced plyometric workout without equipment.')).toMatchObject({ level: 'advanced', theme: 'plyometric', noGear: true, areas: [] });
    expect(parseRequest('Create a fast-feet session using an agility ladder.')).toMatchObject({ theme: 'agility', gear: ['agilityLadder'] });
    expect(parseRequest('Create a goalkeeper leg-strength workout.')).toMatchObject({ theme: 'strength', areas: ['legs'], sport: 'Goalkeeper' });
  });
  it('reads times, exclusions and equipment', () => {
    expect(['1 hour strength', 'half an hour abs', '1.5 h legs', '45 mins', "20'"].map((x) => parseRequest(x).minutes)).toEqual([60, 30, 90, 45, 20]);
    expect(parseRequest('999 min legs').minutes).toBe(120);
    expect(parseRequest('upper body without dumbbells or anything')).toMatchObject({ without: ['dumbbell'], gear: [], areas: ['upper'] });
    expect(parseRequest('cardio, no jumping, no burpees')).toMatchObject({ theme: 'conditioning', noJumps: true, avoid: ['burpee'] });
    expect(parseRequest('jump rope 10 min')).toMatchObject({ theme: 'conditioning', gear: ['jumpRope'] });
    expect(parseRequest('kettlebell swing workout').words).toEqual(['swing']);
  });
  it('tells pain from pain-free, and nothing from something', () => {
    expect(parseRequest('my knee hurts').pain).toBe(true);
    expect(parseRequest('pain-free shoulder mobility, injury prevention').pain).toBe(false);
    expect([parseRequest('hello there'), parseRequest('build me a workout'), parseRequest('abs')].map(isUnderstood)).toEqual([false, false, true]);
  });
});

describe('building a workout from the library', () => {
  it('hip mobility: fits the time and trains the hips', () => {
    const b = build('Create a 20-minute hip mobility session.');
    expect(Math.abs(sessionMinutes(b.plan.sessions[0], match) - 20)).toBeLessThanOrEqual(1);
    expect(main(b).every((e) => areaFit(e, 'hips') > 0)).toBe(true);
    expect(b.plan.sessions[0]).toMatchObject({ title: 'Hip mobility', intensity: 'low' });
  });
  it('advanced plyometrics without equipment: only bodyweight, really advanced', () => {
    const b = build('Create an advanced plyometric workout without equipment.');
    expect(everything(b).every((e) => e.equipmentKeys.every((k) => k === 'bodyweight'))).toBe(true);
    expect(main(b).some((e) => e.difficulty === 'advanced')).toBe(true);
    expect(main(b).length).toBeLessThanOrEqual(6);
  });
  it('ladder session: every main exercise uses the ladder, and a missing ladder is said', () => {
    expect(main(build('fast-feet session using an agility ladder')).every((e) => e.equipmentKeys.includes('agilityLadder'))).toBe(true);
    expect(cautions(build('fast-feet session using an agility ladder', { available: new Set(['bodyweight']) }))).toMatch(/not ticked/);
  });
  it('named exercises, exclusions, dislikes and level are respected', () => {
    expect(main(build('30 min kettlebell swing workout')).some((e) => /swing/i.test(e.name))).toBe(true);
    for (const seed of ['a', 'b', 'c']) {
      expect(everything(build('upper body without push-ups', { seed })).some((e) => /push/i.test(e.name))).toBe(false);
      expect(everything(build('leg strength', { seed, profile: { dislikes: 'lunge' } })).some((e) => /lunge/i.test(e.name))).toBe(false);
      expect(everything(build('beginner strength', { seed })).every((e) => e.difficulty === 'beginner')).toBe(true);
    }
  });
  it('safety wins over the request', () => {
    const flagged = build('advanced plyometric workout', { profile: { monthsTraining: 2, screen: { answeredAt: 0, flags: ['heart'] } } });
    expect(main(flagged).some((e) => e.categoryKeys.includes('plyometric') || e.difficulty !== 'beginner')).toBe(false);
    expect(cautions(flagged)).toMatch(/safety answers/);
    expect(build('leg strength', { profile: { screen: { answeredAt: 0, flags: ['chestPain'] } } }).plan).toMatchObject({ type: 'message', sessions: [] });
    const pain = build('my knee hurts, 15 min legs');
    expect(pain.plan.sessions[0].intensity).toBe('low');
    expect(everything(pain).every((e) => e.difficulty === 'beginner')).toBe(true);
  });
  it('says so when the library cannot fill the time or the wish', () => {
    expect(cautions(build('90 min plyometrics'))).toMatch(/of the 90 minutes/);
    const none = buildWorkout({ library: LIB.filter((e) => e.name === 'Plank'), available: ALL, profile: profile(), request: parseRequest('leg strength'), seed: 'a' });
    expect(none.plan).toMatchObject({ type: 'message', sessions: [] });
  });
  it('prefers what you did not just do; the same seed gives the same workout', () => {
    const first = build('leg strength');
    const ids = new Set(main(first).map((e) => e.id));
    const again = main(build('leg strength', { recent: ids })).filter((e) => ids.has(e.id)).length;
    expect(again).toBeLessThan(ids.size / 2);
    expect(build('leg strength').plan).toEqual(first.plan);
  });
  it('every kind and area becomes a workout with all its exercises, near the time asked', () => {
    for (const kind of ['strength', 'mobility', 'plyometric', 'fast feet', 'cardio', 'recovery', 'warm-up']) {
      for (const area of ['full body', 'upper body', 'legs', 'abs', 'back', 'calves']) {
        for (const min of [10, 30]) {
          const b = build(`${min} min ${area} ${kind}`);
          const s = b.plan.sessions[0];
          expect(s, `${kind} ${area}`).toBeTruthy();
          expect(sessionToCircuit(s, match).missing).toEqual([]);
          const real = sessionMinutes(s, match);
          expect(real <= min + 1 || /more than the/.test(cautions(b)), `${kind} ${area} ${min}: ${real}`).toBe(true);
          expect(new Set(sessionExercises(s).map((x) => x.library_id)).size).toBe(sessionExercises(s).length);
        }
      }
    }
  });
});

describe('changing a session before saving', () => {
  const s = build('30 min leg strength').plan.sessions[0];
  const at = { block: s.blocks.findIndex((b) => b.name === 'main'), index: 0 };
  const get = (x: PlanSession) => x.blocks[at.block].exercises[at.index];
  it('sets and reps carry into the saved workout', () => {
    const e = patchExercise(s, at, { sets: 5, ...withReps({ ...get(s), reps: '8–10/side' }, 6) });
    expect(get(e)).toMatchObject({ sets: 5, reps: '6/side' });
    const block = sessionToCircuit(e, match).circuit.blocks.find((b) => b.kind === 'main')!;
    expect(block).toMatchObject({ rounds: 5 });
    expect(block.exercises[0]).toMatchObject({ reps: 6 });
    expect(sessionMinutes(e, match)).toBeGreaterThan(sessionMinutes(s, match));
  });
  it('swaps, removes and adds; an emptied block goes away', () => {
    const plank = LIB.find((e) => e.name === 'Plank')!;
    const swapped = swapExercise(s, at, plank);
    expect(get(swapped)).toMatchObject({ name: 'Plank', library_id: plank.id, reps: null, sets: get(s).sets });
    expect(get(swapped).duration_sec).toBeGreaterThan(0);
    expect(sessionExercises(addExercises(s, [plank]))).toHaveLength(sessionExercises(s).length + 1);
    let rest = s;
    while (rest.blocks.some((b) => b.name === 'main')) rest = removeExercise(rest, { block: rest.blocks.findIndex((b) => b.name === 'main'), index: 0 });
    expect(rest.blocks.every((b) => b.exercises.length)).toBe(true);
    expect(addExercises(rest, [plank]).blocks.map((b) => b.name)).toEqual(['warm-up', 'main', 'cool-down']);
  });
  it('offers similar exercises you can do', () => {
    const squat = LIB.find((e) => e.name === 'Goblet Squat')!;
    const list = alternatives(squat, LIB, new Set(['bodyweight']), 'intermediate', new Set());
    expect(list.length).toBeGreaterThan(3);
    expect(list.every((e) => e.equipmentKeys.every((k) => k === 'bodyweight') && e.primaryMuscles.some((m) => squat.primaryMuscles.includes(m)))).toBe(true);
  });
});

describe('weekly plan around the calendar', () => {
  const MON = '2026-12-21';
  const week = (p: Partial<CoachProfile>, o: WeekOptions = {}, seed = 'w') => weekPlan(LIB, ALL, profile({ freeDays: [0, 1, 2, 3, 4, 5, 6], ...p }), MON, seed, undefined, o);
  const demanding = (s: PlanSession, busy?: Map<string, BusyDay>) => (s.blocks.length > 0 && s.intensity === 'high') || !!busy?.get(s.date!)?.hard;
  it('never puts two demanding days in a row, whatever the week', () => {
    const busy = new Map([['2026-12-23', { names: ['Leg day'], hard: true }]]);
    for (const months of [2, 12, 60]) for (const goal of ['strength', 'sport', 'fatLoss', 'mobility', 'health'] as const) for (const n of [2, 4, 5, 6, 7]) for (const o of [{}, { busy }, { hardBefore: true }]) {
      const days = week({ monthsTraining: months, goal, sessionsPerWeek: n }, o).sessions;
      days.forEach((s, i) => { if (i) expect(demanding(s, 'busy' in o ? o.busy : undefined) && demanding(days[i - 1], 'busy' in o ? o.busy : undefined), `${months} ${goal} ${n} ${s.date}`).toBe(false); });
      if ('hardBefore' in o) expect(demanding(days[0])).toBe(false);
    }
  });
  it('leaves planned days and rest days alone, and counts planned workouts', () => {
    const busy = new Map([['2026-12-22', { names: ['ABS-01'], hard: false }]]);
    const p = week({ sessionsPerWeek: 3 }, { busy, rest: new Set(['2026-12-24']) });
    expect(trainingSessions(p)).toHaveLength(2);
    expect(p.sessions[1]).toMatchObject({ title: 'ABS-01', blocks: [] });
    expect(p.sessions[3]).toMatchObject({ title: 'Rest', focus: 'Marked as a rest day on your calendar.' });
    expect(p.summary).toMatch(/1 day already has a workout/);
  });
  it('gives the number of sessions you ask for, and says when days are missing', () => {
    for (const n of [1, 3, 6, 7]) expect(trainingSessions(week({ sessionsPerWeek: n }))).toHaveLength(n);
    const few = week({ sessionsPerWeek: 5, freeDays: [0, 3] });
    expect(trainingSessions(few)).toHaveLength(2);
    expect(few.summary).toMatch(/You asked for 5, but only 2/);
    expect(KIND_INTENSITY.recovery).toBe('low');
  });
});
