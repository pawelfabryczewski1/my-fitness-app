import { describe, expect, it } from 'vitest';
import { createJourney, journeyProgress, journeyState, newMilestones, nextInJourney } from '../src/domain/journey/journey';
import { changes, evaluate, outcomeOf, remainingWorkouts, type GuidedJourney } from '../src/domain/journey/engine/engine';
import { SHIPPED_JOURNEYS } from '../src/domain/journey/engine/definitions';
import { problems } from '../src/domain/journey/engine/validate';
import { levelChanges, nextJourney, profileOf } from '../src/domain/journey/engine/profile';
import { insights } from '../src/domain/journey/engine/insights';
import { recommendTrack } from '../src/domain/journey/engine/tracks';
import type { Adjustment, Assessment, ChallengeDef, JourneyDefinition } from '../src/domain/journey/engine/types';
import { GUIDED_TEMPLATES } from '../src/domain/templates/guided';
import { TEMPLATES } from '../src/domain/templates/templates';
import { EXERCISE_SEEDS } from '../src/data/seed/exercises';
import type { Difficulty, WorkoutSession } from '../src/domain/types';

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
  it('proposes a level after easy or hard workouts in a row, never after one, and changes nothing without a yes', () => {
    const at = (rpes: (number | undefined)[], adjustments: Adjustment[] = []) => status(run(ath, A, { path: { ids: ['mobility-1', 'integrated'], at: T0 + 4 * H }, adjustments }), rpes.map((rpe, i) => did('hips-01', 5 + i, { rpe })));
    const yes = (level: Difficulty, hour: number, accepted = true): Adjustment => ({ id: `x${hour}`, at: T0 + hour * H, change: { kind: 'level', challengeId: 'mobility-1', level }, accepted, by: 'coach' });
    expect(at([5]).proposals).toEqual([]);
    expect(at([undefined, undefined, undefined]).proposals).toEqual([]);
    expect(at([5, 5])).toMatchObject({ current: { level: 'beginner' }, proposals: [{ change: { kind: 'level', level: 'intermediate' }, why: { kind: 'easy', n: 2 }, from: 'beginner' }] });
    expect(at([5, 5], [yes('intermediate', 7)])).toMatchObject({ current: { level: 'intermediate', levelWhy: [{ kind: 'adjusted' }] }, proposals: [] });
    // A no is remembered: only new signs bring it back.
    expect(at([5, 5], [yes('intermediate', 7, false)])).toMatchObject({ current: { level: 'beginner' }, proposals: [] });
    expect(at([5, 5, 5, 5], [yes('intermediate', 6.5, false)]).proposals).toHaveLength(1);
    expect(at([5, 5, 9], [yes('intermediate', 6.5)]).proposals).toEqual([]);
    expect(at([5, 5, 9, 10], [yes('intermediate', 6.5)]).proposals[0]).toMatchObject({ change: { level: 'beginner' }, why: { kind: 'hard', n: 2 } });
  });
  it('a newer test says more than the level you agreed on', () => {
    const adjustments: Adjustment[] = [{ id: 'x', at: T0 + 6 * H, change: { kind: 'level', challengeId: 'mobility-1', level: 'advanced' }, accepted: true, by: 'you' }];
    const path = { ids: ['mobility-1', 'integrated'], at: T0 + 4 * H };
    expect(status(run(ath, A, { path, adjustments })).current?.level).toBe('advanced');
    expect(status(run(ath, [...A, result('deep-squat', 40, 9)], { path, adjustments })).current?.level).toBe('intermediate');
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

describe('milestone training and results', () => {
  const pull = def('def_20-pull-ups');
  const now = (s: ReturnType<typeof status>) => s.challenges.flatMap((c) => c.milestones).find((m) => m.status === 'current')!;

  it('the first result decides where you start', () => {
    expect(now(status(run(pull, [result('pull-ups', 0, 1)]))).def.id).toBe('pull-1');
    const s = status(run(pull, [result('pull-ups', 9, 1)]));
    expect(now(s).def.id).toBe('pull-12');
    expect(s.challenges.map((c) => c.status)).toEqual(['done', 'current', 'locked']);
  });
  it('recommends the workouts of the running target, harder ones as you go', () => {
    expect(status(run(pull, [result('pull-ups', 0, 1)])).workout?.stepId).toBe('p1-1');
    expect(status(run(pull, [result('pull-ups', 5, 1)])).challenges[1].pool).toEqual(['p2-1']);
    expect(status(run(pull, [result('pull-ups', 8, 1)])).challenges[1].pool).toEqual(['p2-1', 'p2-2']);
  });
  it('suggests an easier workout after two tests without a better result, and stops when one is better', () => {
    const tests = [result('pull-ups', 5, 1), result('pull-ups', 6, 2), result('pull-ups', 6, 3)];
    expect(now(status(run(pull, tests))).stalled).toBe(1);
    tests.push(result('pull-ups', 5, 4));
    const s = status(run(pull, tests));
    expect(s.workout).toMatchObject({ stepId: 'p2-easy', why: [{ kind: 'foundation', tries: 2 }, { kind: 'supports' }] });
    expect(remainingWorkouts(s, 3, 1)).toEqual(['tpl:pull-assisted', 'tpl:pull-assisted', 'tpl:pull-assisted']);
    expect(status(run(pull, [...tests, result('pull-ups', 7, 5)])).workout?.stepId).toBe('p2-1');
  });
  it('tests before a target was reached do not count against the next one', () => {
    const s = status(run(pull, [result('pull-ups', 4, 1), result('pull-ups', 4, 2), result('pull-ups', 4, 3), result('pull-ups', 5, 4)]));
    expect(now(s)).toMatchObject({ def: { id: 'pull-8' }, stalled: 0 });
  });
  it('works downwards and with a skill: the split closes to zero and is then held', () => {
    const split = def('def_perfect-split');
    const j = (...v: number[]) => run(split, v.map((x, i) => result('split-gap', x, i)));
    expect(now(status(j(35))).def.id).toBe('split-30');
    expect(now(status(j(40, 35))).pct).toBe(0.5);
    const floor = j(35, 0);
    expect(status(floor)).toMatchObject({ complete: false, next: { kind: 'test', testIds: ['split-hold'] } });
    expect(status(run(split, [...floor.run.tests, result('split-hold', 0, 5)])).complete).toBe(false);
    expect(status(run(split, [...floor.run.tests, result('split-hold', 1, 6)])).complete).toBe(true);
  });
  it('the bar moves between targets', () => {
    const push = def('def_100-push-ups');
    const pct = (...v: number[]) => status(run(push, v.map((x, i) => result('push-ups', x, i)))).pct;
    expect(pct(0, 5)).toBeCloseTo(0.5 / 2 / 3);
    expect(pct(0, 5)).toBeLessThan(pct(0, 8));
    expect(pct(0, 20)).toBeCloseTo(1 / 3 + 0.5 / 2 / 3);
  });
  it('says what a result means', () => {
    const tests = [result('pull-ups', 2, 1), result('pull-ups', 4, 2)];
    const o = outcomeOf(run(pull, tests), [], result('pull-ups', 6, 3))!;
    expect(o).toMatchObject({ record: true, sinceLast: 2, sinceStart: 4, finished: false, next: { id: 'pull-8' }, target: { need: 8, gap: 2 } });
    expect(o.reached.map((m) => m.id)).toEqual(['pull-5']);
    expect(outcomeOf(run(pull), [], result('pull-ups', 2, 1))).toMatchObject({ record: false, sinceLast: undefined, sinceStart: undefined });
    expect(outcomeOf(run(pull, tests), [], result('pull-ups', 21, 3))).toMatchObject({ finished: true });
    const split = outcomeOf(run(def('def_perfect-split'), [result('split-gap', 35, 1)]), [], result('split-gap', 38, 2))!;
    expect(split).toMatchObject({ record: false, sinceLast: -3, target: { need: 30, gap: 8 } });
  });
});

describe('ways through a challenge', () => {
  const low = def('def_lower-body');
  const D = 24 * H;
  /** Strong legs, weak jump. */
  const T = [result('squats', 40, 1), result('broad-jump', 120, 2), result('deep-squat', 60, 3), result('one-leg', 15, 4)];
  const way = (id: string, challenge = 'lb-develop', at = T0 + 5 * H) => ({ [challenge]: { id, at } });

  it('tests first, then a recommendation with its reason, and you choose', () => {
    expect(status(run(low)).next).toMatchObject({ kind: 'test', why: [{ kind: 'untested', done: 0, of: 4 }] });
    const s = status(run(low, T));
    expect(s.next).toEqual({ kind: 'track', challengeId: 'lb-develop' });
    expect(s.workout).toBeUndefined();
    expect(s.current!.tracks).toHaveLength(4);
    expect(s.current!.tracks.filter((x) => x.recommended).map((x) => [x.def.id, x.recommended])).toEqual([['lbd-power', { kind: 'weakest', area: 'power', level: 'beginner' }]]);
  });
  it('recommends the combined way when no area stands out, and nothing without tests', () => {
    const even = [result('squats', 5, 1), result('broad-jump', 100, 2), result('deep-squat', 5, 3), result('one-leg', 2, 4)];
    expect(recommendTrack(low.challenges[0], status(run(low, even)).areas)).toEqual({ id: 'lbd-combined', why: { kind: 'even', level: 'beginner' } });
    expect(recommendTrack(low.challenges[0], status(run(low)).areas)).toBeUndefined();
  });
  it('trains the way you chose, and switching keeps every workout', () => {
    const s = status(run(low, T, { tracks: way('lbd-power') }), [did('feet-01', 6)]);
    expect(s.workout).toMatchObject({ workoutId: 'tpl:feet-01', why: [{ kind: 'track', track: 'Explosive Power' }, { kind: 'level', area: 'power', level: 'beginner' }] });
    const other = status(run(low, T, { tracks: way('lbd-mobility') }), [did('feet-01', 6)]);
    expect(other.current!.workouts).toBe(1);
    expect(other.workout?.workoutId).toBe('tpl:hips-02');
  });
  it('does not repeat one workout again and again without a reason', () => {
    const s = status(run(low, T, { tracks: way('lbd-power') }), [did('feet-01', 6), did('feet-01', 7)]);
    expect(s.workout?.workoutId).toBe('tpl:power-01');
    expect(s.workout?.why).toContainEqual({ kind: 'variety' });
  });
  it('asks for new tests before the next split, and finishes only when results improved', () => {
    const first = Array.from({ length: 8 }, (_, i) => did(i % 2 ? 'power-01' : 'feet-01', 6 + i));
    const tracks = { ...way('lbd-power'), ...way('lbs-strength', 'lb-sharpen', T0 + 21 * H) };
    expect(status(run(low, T, { tracks: way('lbd-power') }), first)).toMatchObject({ current: { def: { id: 'lb-sharpen' } }, next: { kind: 'test', why: [{ kind: 'fork' }] } });
    const again = [...T, result('broad-jump', 170, 20)];
    expect(status(run(low, again, { tracks: way('lbd-power') }), first).next).toEqual({ kind: 'track', challengeId: 'lb-sharpen' });
    const all = [...first, ...Array.from({ length: 6 }, (_, i) => did('legs-07', 30 + i)), ...['legs-08', 'power-01', 'control-01', 'mix-02'].map((k, i) => did(k, 40 + i))];
    const s = status(run(low, again, { tracks }), all, T0 + 60 * H);
    expect(s).toMatchObject({ complete: false, next: { kind: 'test' } });
    expect(s.next).toMatchObject({ testIds: ['squats', 'deep-squat', 'one-leg'] });
    // A test that shows nothing new sends you back to training, not to the same test.
    expect(status(run(low, [...again, result('squats', 40, 50), result('deep-squat', 60, 50), result('one-leg', 15, 50)], { tracks }), all, T0 + 60 * H).next?.kind).toBe('workout');
    expect(status(run(low, [...again, result('squats', 45, 50)], { tracks }), all, T0 + 60 * H).complete).toBe(true);
  });
  it('offers another workout for one you keep skipping, and a substitute when equipment is missing', () => {
    const j = (skips: number[], adjustments: Adjustment[] = [], lacking: string[] = []) => {
      const x = run(low, T, { tracks: way('lbd-strength'), adjustments });
      x.run.context = { skips: new Map([['tpl:legs-06', skips]]), lacking: new Set(lacking), favourites: new Set() };
      return x;
    };
    expect(status(j([T0 + 2 * D])).proposals).toEqual([]);
    const [p] = status(j([T0 + 2 * D, T0 + 3 * D])).proposals;
    expect(p).toEqual({ change: { kind: 'swap', challengeId: 'lb-develop', stepId: 'lbd-3', to: 'tpl:legs-09' }, why: { kind: 'skipped', n: 2 } });
    const s = status(j([T0 + 2 * D, T0 + 3 * D], [{ id: 'x', at: T0 + 4 * D, change: p.change, accepted: true, by: 'coach' }]));
    expect(s.proposals).toEqual([]);
    expect(s.workout?.workoutId).toBe('tpl:legs-09');
    expect(status(j([], [], ['tpl:legs-06'])).workout?.workoutId).toBe('tpl:legs-09');
    expect(status(j([], [], ['tpl:legs-06', 'tpl:legs-09'])).workout).toMatchObject({ workoutId: 'tpl:legs-01', why: expect.arrayContaining([{ kind: 'gearSkip' }]) });
    expect(status(j([], [], ['01', '04', '06', '09', '10'].map((k) => `tpl:legs-${k}`))).workout?.why).toContainEqual({ kind: 'needsGear' });
  });
  it('suggests another pace only after three weeks that point the same way', () => {
    const j = (adjustments: Adjustment[] = []) => run(low, T, { tracks: way('lbd-power'), adjustments });
    const weekly = (days: number[]) => days.map((d) => did('feet-01', d * 24));
    expect(status(j(), weekly([1, 8, 15]), T0 + 15 * D).proposals).toEqual([]);
    const s = status(j(), weekly([1, 8, 15]), T0 + 22.5 * D);
    expect(s.proposals).toMatchObject([{ change: { kind: 'pace', perWeek: 1 }, from: 3 }]);
    // Two weeks off is a break, not a slower pace.
    expect(status(j(), weekly([1]), T0 + 30 * D).proposals).toEqual([]);
    expect(status(j([{ id: 'x', at: T0 + 22.5 * D, change: { kind: 'pace', perWeek: 1 }, accepted: true, by: 'coach' }]), weekly([1, 8, 15]), T0 + 23 * D)).toMatchObject({ pace: 1, proposals: [] });
  });
  it('reports the profile, what changed and what to do next', () => {
    const later = [...T, result('broad-jump', 170, 50)];
    const p = profileOf(low, later);
    expect(p).toMatchObject({ strongest: [], weakest: [], startLevel: 'beginner' });
    expect(profileOf(low, T)).toMatchObject({ weakest: ['power'], strongest: ['strength', 'mobility', 'stability'] });
    expect(p.tested.find((a) => a.area === 'power')).toMatchObject({ start: 'beginner', now: 'intermediate' });
    expect(levelChanges(low, later, T0 + 10 * H)).toEqual([{ area: 'power', from: 'beginner', to: 'intermediate' }]);
    expect(nextJourney(low, profileOf(low, T), SHIPPED_JOURNEYS, [])).toMatchObject({ area: 'power', def: { id: 'def_explosive-performance' } });
    expect(nextJourney(low, profileOf(low, T), SHIPPED_JOURNEYS, ['def_explosive-performance'])).toMatchObject({ def: { id: 'def_athletic-performance' } });
    const j = run(low, later, { tracks: way('lbd-power') });
    expect(insights(j, status(j), [], T0 + 60 * H).map((x) => x.kind)).toEqual(['better', 'nextChallenge']);
  });
  it('a way without workouts or areas cannot be published', () => {
    const c = low.challenges[0];
    const bad = { ...low, challenges: [{ ...c, tracks: [{ id: 'a', name: '', description: '', areas: [], steps: [] }] }] };
    expect(problems(bad, () => true).map((x) => x.kind)).toEqual(expect.arrayContaining(['fewTracks', 'trackName', 'trackAreas', 'trackSteps']));
  });
});
