import { describe, expect, it } from 'vitest';
import { createJourney, journeyProgress, journeyState, newMilestones, nextInJourney } from '../src/domain/journey/journey';
import { changes, evaluate, remainingWorkouts, type GuidedJourney } from '../src/domain/journey/engine/engine';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { problems } from '../src/domain/journey/engine/validate';
import type { Assessment, ChallengeDef, JourneyDefinition } from '../src/domain/journey/engine/types';
import { GUIDED_TEMPLATES } from '../src/domain/templates/guided';
import { TEMPLATES } from '../src/domain/templates/templates';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import type { WorkoutSession } from '../src/domain/types';

const T0 = new Date(2026, 11, 1, 12).getTime();
const H = 3_600_000;
const def = (id: string) => SHIPPED_JOURNEYS.find((d) => d.id === id)!;
const refs = (d: JourneyDefinition) => d.challenges.flatMap((c) => c.steps.flatMap((s) => [s.workout, ...(s.alternatives ?? [])]));
/** Each reference stands for a workout with the same id. */
const run = (d: JourneyDefinition, tests: Assessment[] = [], patch: Partial<GuidedJourney> = {}): GuidedJourney =>
  ({ ...createJourney({ id: 'j', defId: d.id, startDate: '2026-12-01' }, T0), workoutIds: [...new Set(refs(d))], run: { def: d, tests, circuits: new Map(refs(d).map((r) => [r, r])) }, ...patch }) as GuidedJourney;
let n = 0;
const did = (workout: string, hour: number, more: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: `s${++n}`, journeyId: 'j', circuitId: workout.startsWith('tpl:') ? workout : `tpl:${workout}`, circuitSnapshot: { name: 'x' } as never, startedAt: T0 + hour * H, endedAt: T0 + hour * H + 60_000,
  activeDurationMs: 60_000, endedEarly: false, sets: [], createdAt: 0, updatedAt: 0, ...more,
});
const result = (testId: string, value: number, hour: number): Assessment => ({ id: `a${++n}`, journeyId: 'j', testId, value, at: T0 + hour * H, createdAt: 0, updatedAt: 0 });
const status = (j: GuidedJourney, s: WorkoutSession[] = [], now = T0 + 1000 * H) => evaluate(j, s, now);
const statuses = (c: { steps: { status: string }[] }) => c.steps.map((s) => s.status);

describe('sequential', () => {
  const legs = def('def_stronger-legs');
  const all = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => did(`legs-${String(from + i).padStart(2, '0')}`, from + i));

  it('opens only the first workout, then one at a time', () => {
    const j = run(legs);
    let s = status(j);
    expect(statuses(s.challenges[0])).toEqual(['next', 'locked', 'locked', 'locked', 'locked']);
    expect(s.challenges[1].status).toBe('locked');
    s = status(j, all(1, 2));
    expect(statuses(s.challenges[0])).toEqual(['done', 'done', 'next', 'locked', 'locked']);
    expect(s.workout?.workoutId).toBe('tpl:legs-03');
  });
  it('unlocks the next challenge after all mandatory workouts and finishes the journey', () => {
    const j = run(legs);
    expect(status(j, all(1, 4)).challenges[1].status).toBe('locked');
    const half = status(j, all(1, 5));
    expect(half.challenges.map((c) => c.status)).toEqual(['done', 'current']);
    expect(half.pct).toBe(0.5);
    const end = status(j, all(1, 10));
    expect(end).toMatchObject({ complete: true, pct: 1, next: { kind: 'finish' }, workouts: { done: 10, total: 10 } });
  });
  it('repeats, a session saved twice and a workout of a locked challenge never add progress', () => {
    const j = run(legs);
    const one = did('legs-01', 1);
    const s = status(j, [one, one, did('legs-01', 2), did('legs-08', 3)]);
    expect(s.workouts.done).toBe(1);
    expect(s.challenges[0].steps[0].times).toBe(2);
    expect(s.challenges[1].status).toBe('locked');
    expect(s.challenges[1].steps.every((x) => x.times === 0)).toBe(true);
  });
  it('a workout stopped before half of its sets does not count; deleting one takes the progress back', () => {
    const j = run(legs);
    expect(status(j, [did('legs-01', 1, { endedEarly: true, sets: [{ status: 'skipped' }] as never })]).workouts.done).toBe(0);
    expect(status(j, [did('legs-01', 1, { deletedAt: 5 })]).workouts.done).toBe(0);
  });
  it('optional workouts do not hold you up, substitutes count, and a minimum is enough', () => {
    const c: ChallengeDef = { id: 'c', name: 'C', description: '', mode: 'sequential', milestones: [], minWorkouts: 2,
      steps: [{ id: '1', workout: 'tpl:a', alternatives: ['tpl:z'] }, { id: '2', workout: 'tpl:b', optional: true }, { id: '3', workout: 'tpl:c' }, { id: '4', workout: 'tpl:d' }] };
    const j = run({ ...legs, challenges: [c] });
    expect(statuses(status(j).challenges[0])).toEqual(['next', 'locked', 'locked', 'locked']);
    expect(statuses(status(j, [did('z', 1)]).challenges[0])).toEqual(['done', 'open', 'next', 'locked']);
    expect(status(j, [did('z', 1), did('c', 2)]).complete).toBe(true);
  });
  it('recognises a ready-made workout that was deleted and added again', () => {
    expect(status(run(legs), [did('gone', 1, { circuitId: 'old', circuitSnapshot: { templateKey: 'legs-01' } as never })]).workouts.done).toBe(1);
  });
  it('keeps what was unlocked when the definition gets a new workout', () => {
    const changed = { ...legs, challenges: [{ ...legs.challenges[0], steps: [...legs.challenges[0].steps, { id: 'new', workout: 'tpl:legs-06' }] }, legs.challenges[1]] };
    const done = all(1, 6);
    expect(status(run(changed, [], { opened: ['legs-foundation', 'legs-strength'] }), done).challenges[1].status).not.toBe('locked');
  });
  it('pausing gives nothing to do and loses nothing', () => {
    const s = status(run(legs, [], { status: 'paused' }), all(1, 3));
    expect(s.next).toBeUndefined();
    expect(s.workouts.done).toBe(3);
  });
});

describe('milestones', () => {
  const push = def('def_100-push-ups');
  it('asks for a baseline first and workouts alone never reach a target', () => {
    const s = status(run(push), Array.from({ length: 20 }, (_, i) => did('push-01', i)));
    expect(s.next).toMatchObject({ kind: 'test', testIds: ['push-ups'] });
    expect(s.challenges[0].milestones.map((m) => m.status)).toEqual(['current', 'locked']);
  });
  it('one result can pass several targets, across challenges', () => {
    const s = status(run(push, [result('push-ups', 45, 1)]));
    expect(s.challenges.flatMap((c) => c.milestones.map((m) => m.status))).toEqual(['done', 'done', 'done', 'current', 'locked', 'locked']);
    expect(s.challenges.map((c) => c.status)).toEqual(['done', 'current', 'locked']);
  });
  it('keeps every result; a worse one later does not undo a target', () => {
    const s = status(run(push, [result('push-ups', 12, 1), result('push-ups', 8, 2)]));
    expect(s.challenges[0].milestones[0].status).toBe('done');
    expect(s.challenges[0].milestones[1].conditions[0]).toMatchObject({ have: 12, need: 20, met: false });
  });
  it('suggests a test again after three workouts', () => {
    const j = run(push, [result('push-ups', 12, 1)]);
    expect(status(j, [did('push-01', 2)]).next?.kind).toBe('workout');
    expect(status(j, [did('push-01', 2), did('push-02', 3), did('push-01', 4)]).next).toMatchObject({ kind: 'test', why: [{ kind: 'retest', workouts: 3 }] });
  });
  it('needs every condition of a milestone', () => {
    const d = def('def_explosive-performance');
    const first = ['control-01', 'plank-01', 'gk-stability', 'legs-05'].map((k, i) => did(k, i + 1));
    const tests = [result('squats', 50, 10), result('wall-sit', 100, 11)];
    expect(status(run(d, tests), first).challenges[1].milestones.map((m) => m.status)).toEqual(['done', 'current']);
    const four = [12, 13, 14, 15].map((h) => did('legs-06', h));
    expect(status(run(d, tests), [...first, ...four]).challenges[1].status).toBe('done');
  });
  it('handles targets where lower is better', () => {
    const c: ChallengeDef = { id: 'c', name: 'C', description: '', mode: 'milestone', steps: [{ id: '1', workout: 'tpl:a' }], milestones: [{ id: 'm', name: 'M', conditions: [{ type: 'test', testId: 't', target: 4 }] }] };
    const d: JourneyDefinition = { ...push, challenges: [c], tests: [{ id: 't', name: 'Sprint', kind: 'time', unit: 's', how: '', lowerIsBetter: true }] };
    expect(status(run(d, [result('t', 5, 1), result('t', 4.5, 2)])).challenges[0].goals[0].met).toBe(false);
    expect(status(run(d, [result('t', 5, 1), result('t', 4.5, 2)])).challenges[0].milestones[0].conditions[0].part).toBeCloseTo(0.5);
    expect(status(run(d, [result('t', 3.9, 1)])).complete).toBe(true);
  });
});

describe('adaptive', () => {
  const ath = def('def_athletic-performance');
  const names = (ids: string[]) => ids.map((id) => ath.challenges.find((c) => c.id === id)!.name);
  const A = [result('push-ups', 30, 1), result('deep-squat', 10, 2), result('broad-jump', 180, 3)];
  const B = [result('push-ups', 5, 1), result('deep-squat', 120, 2), result('broad-jump', 120, 3)];

  it('gives the paths of the two examples in the brief', () => {
    expect(names(status(run(ath, A)).suggestions[0].ids)).toEqual(['Mobility Foundation', 'Advanced Hip Mobility', 'Explosive Power Development', 'Integrated Athletic Performance']);
    expect(names(status(run(ath, B)).suggestions[0].ids)).toEqual(['Strength Foundation', 'Lower Body Strength', 'Plyometric Introduction', 'Integrated Athletic Performance']);
  });
  it('explains each choice, names untested areas and offers another order', () => {
    const [best, other] = status(run(ath, A)).suggestions;
    expect(best.why['mobility-1']).toEqual({ kind: 'weakest', area: 'mobility', level: 'beginner' });
    expect(best.untested).toContain('speed');
    expect(best.strong).toEqual(['strength']);
    expect(other.focus).toBe('power');
  });
  it('starts with tests and never sets a path by itself', () => {
    expect(status(run(ath)).next).toMatchObject({ kind: 'test' });
    const s = status(run(ath, A), [did('hips-01', 5)]);
    expect(s.challenges).toEqual([]);
    expect(s.workouts.done).toBe(0);
  });
  it('after accepting, only a newer test brings a new suggestion', () => {
    const path = { ids: status(run(ath, A)).suggestions[0].ids, at: T0 + 4 * H };
    const j = run(ath, A, { path });
    expect(status(j).current?.def.id).toBe('mobility-1');
    expect(status(j).suggestions).toEqual([]);
    const later = run(ath, [...A, result('deep-squat', 95, 50)], { path });
    expect(status(later).challenges.map((c) => c.def.id)).toEqual(path.ids);
    expect(status(later).suggestions[0].ids).not.toEqual(path.ids);
  });
  it('raises the level after easy workouts and lowers it after a very hard one', () => {
    const j = run(ath, A, { path: { ids: ['mobility-1', 'integrated'], at: T0 + 4 * H } });
    const at = (rpes: (number | undefined)[]) => { const s = status(j, rpes.map((rpe, i) => did('hips-01', 5 + i, { rpe }))); return s.challenges[0]; };
    expect(at([]).level).toBe('beginner');
    expect(at([5, 5])).toMatchObject({ level: 'intermediate', levelWhy: [{ kind: 'stepUp', easy: 2 }] });
    expect(at([5, 5, 9]).level).toBe('beginner');
    expect(at([undefined, undefined, undefined]).level).toBe('beginner');
  });
  it('finishes after its number of workouts and asks for new tests after some weeks', () => {
    const j = run(ath, A, { path: { ids: ['mobility-1', 'integrated'], at: T0 + 4 * H } });
    expect(evaluate(j, [did('hips-01', 5)], T0 + 48 * H).next?.kind).toBe('workout');
    expect(evaluate(j, [did('hips-01', 5)], T0 + 40 * 24 * H).next).toMatchObject({ kind: 'test', why: [{ kind: 'reassess', weeks: 4 }] });
    expect(status(j, [1, 2, 3, 4, 5, 6].map((i) => did('hips-01', 5 + i))).challenges.map((c) => c.status)).toEqual(['done', 'current']);
  });
  it('keeps progress when a new path puts challenges in another order', () => {
    const done = [1, 2, 3, 4, 5, 6].map((i) => did('hips-01', 5 + i));
    const path = { ids: ['mobility-1', 'power-2', 'integrated'], at: T0 + 4 * H };
    const s = status(run(ath, [...A, result('broad-jump', 100, 60)], { path }), done).suggestions[0];
    expect(s.ids[0]).toBe('mobility-1');
    expect(s.why['mobility-1']).toEqual({ kind: 'done' });
  });
});

describe('hybrid and the rest of the app', () => {
  const mix = def('def_explosive-performance');
  const foundation = () => ['control-01', 'plank-01', 'gk-stability', 'legs-05'].map((k, i) => did(k, i + 1));
  it('runs all three modes in one journey', () => {
    const s1 = foundation();
    const s2 = [12, 13, 14, 15].map((h) => did('legs-06', h));
    const s3 = [21, 22, 23, 24, 25, 26].map((h) => did('power-01', h));
    const tests = [result('squats', 50, 10), result('wall-sit', 100, 11), result('broad-jump', 170, 20)];
    let s = status(run(mix, tests), [...s1, ...s2]);
    expect(s.current).toMatchObject({ def: { id: 'exp-plyo' }, level: 'intermediate' });
    s = status(run(mix, tests), [...s1, ...s2, ...s3]);
    expect(s.current?.def.id).toBe('exp-peak');
    expect(s.pct).toBeCloseTo(0.75, 1);
    expect(status(run(mix, [...tests, result('broad-jump', 215, 30)]), [...s1, ...s2, ...s3]).complete).toBe(true);
  });
  it('reports each change once', () => {
    const [a, b, c, d] = foundation();
    const j = run(mix);
    const before = status(j, [a, b, c]);
    const after = status(j, [a, b, c, d]);
    expect(changes(before, after).map((e) => e.kind)).toEqual(['challenge', 'unlocked']);
    expect(changes(after, status(j, [a, b, c, d, d]))).toEqual([]);
    expect(newMilestones(j, [a, b, c], d, new Set()).map((m) => m.own?.name)).toEqual(['Foundation & Stability']);
  });
  it('answers the questions Today, the calendar and the coach ask', () => {
    const j = run(mix);
    const now = T0 + 5 * H;
    expect(nextInJourney(j, [], new Set(), now)).toBe('tpl:control-01');
    const p = journeyProgress(j, foundation(), now);
    expect(p).toMatchObject({ done: 4, pct: 0.25, weekly: 3 });
    expect(p.workouts.get('tpl:power-01')?.locked).toBe(true);
    expect(journeyState(j, p, now).kind).toBe('open');
    expect(nextInJourney(j, foundation(), new Set(), now)).toBeUndefined(); // three a week are done
  });
  it('plans only what is left, in order', () => {
    const left = remainingWorkouts(status(run(def('def_stronger-legs')), [did('legs-01', 1)]), 3, 2);
    expect(left).toEqual(['02', '03', '04', '05', '06', '07'].map((x) => `tpl:legs-${x}`));
  });
});

describe('definitions', () => {
  const keys = new Set([...TEMPLATES, ...GUIDED_TEMPLATES].map((x) => `tpl:${x.key}`));
  it.each(SHIPPED_JOURNEYS.map((d) => [d.name, d] as const))('%s has no problems and unique ids', (_, d) => {
    expect(problems(d, (r) => keys.has(r))).toEqual([]);
    const ids = d.challenges.flatMap((c) => [c.id, ...c.steps.map((s) => s.id), ...c.milestones.map((m) => m.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('new workouts use existing exercises', () => {
    const known = new Set(EXERCISE_SEEDS.map((e) => (e.id.startsWith('ex_') ? e.id : `ex_${e.id}`)));
    expect(GUIDED_TEMPLATES.flatMap((x) => x.blocks.flatMap((b) => b.items.map((i) => i.id))).filter((id) => !known.has(id))).toEqual([]);
    expect(SHIPPED_JOURNEYS.map((d) => d.cover?.exerciseId).filter((id) => id && !known.has(id))).toEqual([]);
  });
  it('finds what would make a journey impossible', () => {
    const legs = def('def_stronger-legs');
    const [a, b] = legs.challenges;
    const kinds = (d: Partial<JourneyDefinition>) => problems({ ...legs, ...d }, () => true).map((p) => p.kind);
    expect(kinds({ name: ' ', challenges: [] })).toEqual(['name', 'noChallenges']);
    expect(kinds({ challenges: [{ ...a, requires: [b.id] }, { ...b, requires: [a.id] }] })).toEqual(['cycle', 'cycle']);
    expect(kinds({ challenges: [{ ...a, mode: 'milestone' }] })).toEqual(['noMilestones']);
    expect(kinds({ challenges: [{ ...a, minWorkouts: 9 }] })).toEqual(['tooMany']);
    expect(kinds({ challenges: [{ ...a, unlock: [{ type: 'workouts', count: 2 }] }] })).toEqual(['neverMet']);
    expect(kinds({ path: 'adaptive' })).toContain('noTests');
  });
});
