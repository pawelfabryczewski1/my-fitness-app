import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { FitnessDB } from '../src/data/db';
import { ensurePresetCircuits } from '../src/data/seed/presetCircuits';
import { ensureSeeded } from '../src/data/seed/seedDb';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import { EQUIPMENT_SEEDS } from '../src/data/seed/taxonomy';
import { buildWorkout } from '../src/domain/coach/compose';
import { sessionExercises } from '../src/domain/coach/edit';
import { exerciseMatcher } from '../src/domain/coach/plan';
import { recommend, NO_CRITERIA, type RecommendInput } from '../src/domain/coach/recommend';
import { parseRequest } from '../src/domain/coach/request';
import { todayPlan, weekPlan } from '../src/domain/coach/rules';
import { BODY_AREAS, careOf, clashes, clashesIn, isImpact, needsDoctor, readAreas, readsNoJumps, readsWarning } from '../src/domain/coach/safety';
import { quickWorkout, type SuggestInput } from '../src/domain/coach/suggest';
import { defaultProfile, type CoachProfile } from '../src/domain/coach/types';
import { workoutLevel } from '../src/domain/circuit/profile';
import { shortWorkouts } from '../src/domain/today/today';
import type { Circuit, Exercise } from '../src/domain/types';

const LIB: Exercise[] = EXERCISE_SEEDS.map((s) => ({ ...s, createdAt: 0, updatedAt: 0, isFavorite: false }));
const exMap = new Map(LIB.map((e) => [e.id, e]));
const ALL = new Set(EQUIPMENT_SEEDS.map((e) => e.key));
const BODY = new Set(['bodyweight']);
const match = exerciseMatcher(LIB);
const profile = (p: Partial<CoachProfile> = {}): CoachProfile => ({ ...defaultProfile(), monthsTraining: 12, screen: { answeredAt: 0, flags: [] }, ...p });
const build = (text: string, p: Partial<CoachProfile> = {}, seed = 'a') => buildWorkout({ library: LIB, available: ALL, profile: profile(p), request: parseRequest(text), seed });
const used = (plan: ReturnType<typeof build>['plan']) => plan.sessions.flatMap((s) => sessionExercises(s)).map((x) => match(x)!);
const said = (b: ReturnType<typeof build>) => b.why.map((w) => w.text).join(' ');
const ACL = 'Torn ACL in left knee, no jumping, no deep squats';

/** The ready-made workouts, as a new person gets them. */
const circuits = new Map<string, Circuit>();
beforeAll(async () => {
  const db = new FitnessDB('safety-test');
  await ensureSeeded(db);
  await ensurePresetCircuits(db);
  for (const c of await db.circuits.toArray()) circuits.set(c.id, c);
});
const input = (p?: Partial<CoachProfile>): SuggestInput => ({ today: '2026-12-31', timeZone: 'Europe/Warsaw', now: Date.UTC(2026, 11, 31, 10), circuits, journeys: new Map(), schedule: [], sessions: [], exMap, profile: p && profile(p) });

describe('reading what somebody writes about their body', () => {
  it('hears chest pain, dizziness and fainting, however it is put', () => {
    for (const s of ['chest pain, 20 minute workout', '20 min legs but dizzy', 'I fainted last week', 'my chest hurts', 'pain in my chest', 'tightness in chest', 'light-headed today', 'I nearly passed out']) expect(readsWarning(s), s).toBe(true);
    for (const s of ['chest workout', 'no chest pain', 'without dizziness or fainting', 'chest and back, no pain', 'pain-free chest press', 'my knee hurts', 'heart rate training', 'chest day', 'sore chest']) expect(readsWarning(s), s).toBe(false);
  });
  it('finds the area that hurts, and leaves a plain wish alone', () => {
    const cases: [string, string[]][] = [
      ['20 min legs, bad knee', ['knee']], ['leg workout, torn meniscus', ['knee']], ['legs with knee surgery', ['knee']], ['legs, knee problems', ['knee']], ['herniated disc', ['lowerBack']],
      ['shoulder tendinitis', ['shoulder']], ['my lower back hurts', ['lowerBack']], ['sprained ankle', ['ankle']], ['tennis elbow', ['elbow']],
      ['20-minute hip mobility session', []], ['back workout', []], ['pain-free shoulder mobility', []], ['knee-friendly', []], ['injury prevention for runners', []], ['strong shoulders', []], ['no knee pain, legs', []],
    ];
    for (const [text, areas] of cases) expect(readAreas(text), text).toEqual(areas);
  });
  it('reads the injuries in the profile until something is tapped', () => {
    expect(careOf(profile({ injuries: ACL }))).toEqual({ areas: ['knee'], noJumps: true });
    expect(careOf(profile({ injuries: 'left shoulder' })).areas).toEqual(['shoulder']);
    expect(careOf(profile({ injuries: ACL, careAreas: [], noJumps: false }))).toEqual({ areas: [], noJumps: false });
    expect(careOf(undefined)).toEqual({ areas: [], noJumps: false });
    expect([readsNoJumps('no plyometrics'), readsNoJumps('low impact'), readsNoJumps('I love jumping')]).toEqual([true, true, false]);
    expect([needsDoctor(profile()), needsDoctor(profile({ injuries: 'chest pain when running' })), needsDoctor(profile({ screen: { answeredAt: 0, flags: ['chestPain'] } }))]).toEqual([false, true, true]);
  });
});

describe('chest pain, dizziness or fainting stops every suggestion', () => {
  const red = { screen: { answeredAt: 0, flags: ['chestPain' as const] } };
  it('typed or ticked: no workout is built', () => {
    for (const s of ['chest pain, 20 minute workout', '20 min legs but dizzy']) {
      const { plan } = build(s);
      expect(plan).toMatchObject({ type: 'message', sessions: [] });
      expect(plan.summary).toMatch(/doctor/);
    }
    expect(build('20 min legs', red).plan.sessions).toEqual([]);
    expect(weekPlan(LIB, ALL, profile(red), '2026-12-31', 's').sessions).toEqual([]);
  });
  it('nothing is offered to start', () => {
    for (const m of [10, 20, 30, 45, 60]) expect(quickWorkout(input(red), m, ALL)).toBeUndefined();
    expect(shortWorkouts(input(red), ALL, 10)).toEqual([]);
    expect(recommend({ ...input(red), available: ALL, facets: () => { throw new Error('not needed'); } } as unknown as RecommendInput, NO_CRITERIA)).toEqual([]);
  });
});

describe('injuries shape the workout', () => {
  it('no jumps means none, in 200 sessions', () => {
    for (let i = 0; i < 100; i++) {
      const p = profile({ goal: 'sport', noJumps: true });
      expect(used(todayPlan(LIB, ALL, p, { kind: 'fullBodyA', minutes: 45, seed: `s${i}`, power: true })).filter(isImpact)).toEqual([]);
      expect(used(build('20 min explosive legs', { noJumps: true }, `q${i}`).plan).filter(isImpact)).toEqual([]);
    }
  }, 60_000);
  it('the torn ACL of the review gets no squats, lunges or jumps, and is told why', () => {
    for (let i = 0; i < 30; i++) {
      const b = build('20 min explosive legs', { injuries: ACL }, `q${i}`);
      expect(b.plan.sessions.length).toBe(1);
      expect(used(b.plan).filter((e) => /squat|lunge|jump|step-up/i.test(e.name) || isImpact(e)).map((e) => e.name)).toEqual([]);
      expect(said(b)).toMatch(/Leaves out exercises that load your knees and jumps/);
    }
  }, 60_000);
  it('every area leaves something to train, and never an exercise it rules out', () => {
    for (const area of BODY_AREAS) {
      const care = { areas: [area], noJumps: false };
      for (const kind of ['fullBodyA', 'upper', 'lower', 'mobility'] as const) for (const seed of ['a', 'b']) {
        const plan = todayPlan(LIB, ALL, profile({ careAreas: [area] }), { kind, minutes: 30, seed });
        expect(used(plan).filter((e) => clashes(e, care)), `${area} ${kind}`).toEqual([]);
      }
      expect(used(build('20 min strength', { careAreas: [area] }).plan).length, area).toBeGreaterThan(3);
    }
  });
  it('typed for one workout only', () => {
    const b = build('20 min legs, bad knee');
    expect(used(b.plan).filter((e) => clashes(e, { areas: ['knee'], noJumps: false }))).toEqual([]);
    expect(said(b)).toMatch(/load your knees/);
    expect(said(build('20 min legs'))).not.toMatch(/Leaves out exercises that load/);
  });
  it('pregnancy asks for the safety questions first', () => {
    expect(build('I am pregnant, 20 minute workout').plan).toMatchObject({ type: 'message', sessions: [] });
    expect(build('I am pregnant, 20 minute workout', { screen: { answeredAt: 0, flags: ['pregnancy'] } }).plan.sessions.length).toBe(1);
  });
});

describe('quick workout', () => {
  it('stays at the level of a new person, who gets a workout for every time', () => {
    for (const m of [10, 15, 20, 30, 45, 60]) {
      const c = quickWorkout(input(), m, BODY);
      expect(c, `${m}`).toBeTruthy();
      expect(workoutLevel(c!, exMap), `${m} ${c!.name}`).toBe('beginner');
    }
    expect(workoutLevel(quickWorkout(input({ levelOverride: 'advanced' }), 45, ALL)!, exMap)).not.toBe('beginner');
  });
  it('leaves out workouts with something you go easy on', () => {
    for (const area of BODY_AREAS) for (const m of [20, 45]) expect(clashesIn(quickWorkout(input({ careAreas: [area] }), m, ALL), exMap, { areas: [area], noJumps: false })).toEqual([]);
  });
});

describe('areas to leave out', () => {
  it('"not legs" trains something else', () => {
    for (const s of ['not legs, 20 min', 'everything except legs 20 min', '20 min strength, no legs']) {
      expect(parseRequest(s)).toMatchObject({ areas: [], avoidAreas: ['legs'], avoid: [] });
      const main = build(s).plan.sessions[0].blocks.find((b) => b.name === 'main')!.exercises.map((x) => match(x)!);
      expect(main.filter((e) => ['quads', 'hamstrings', 'glutes', 'calves'].includes(e.primaryMuscles[0])), s).toEqual([]);
    }
    expect(parseRequest('no squats, 20 min legs')).toMatchObject({ areas: ['legs'], avoidAreas: [], avoid: ['squat'] });
  });
});
