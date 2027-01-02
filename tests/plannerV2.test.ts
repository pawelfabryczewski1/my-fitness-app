// The acceptance fixture of Planner V2: effort, load, groups, rules, proposals and the muscle map. Numbers come from the prompt.
import 'fake-indexeddb/auto';
import { beforeAll, describe, expect, it } from 'vitest';
import { plusDays, zonedToUtc } from '../src/domain/calendar/time';
import { previewChanges, type PlanContext } from '../src/domain/planner/changes';
import { editCommitment, logCommitment } from '../src/domain/planner/commitments';
import { buildDraft, evaluateDraft } from '../src/domain/planner/draft';
import { activeSeconds, bandOf, catalogueEffort, effortBase, historyEffort, workoutEffort, type EffortRatings } from '../src/domain/planner/effort';
import { exposure } from '../src/domain/planner/exposure';
import { snapshotOf } from '../src/domain/planner/kinds';
import { loadFor } from '../src/domain/planner/load';
import { countedItems, type PlanItem } from '../src/domain/planner/plan';
import { RATINGS } from '../src/domain/planner/ratings';
import type { Commitment, WeekPrefs } from '../src/domain/planner/types';
import { clusters, groupFacts, issuesOf, weekState, weekView } from '../src/domain/planner/week';
import type { Circuit, WorkoutSession } from '../src/domain/types';
import { context, EFFORTS, entry, football, HOURS, lib, loadContent, match, MON, NOW, PREFS, sampleWeek, SAT, TZ, WEEK } from './fixtures/plannerV2';

const SUN = '2027-01-10';
const at = (n: number) => plusDays(WEEK, n);
const items = (ctx: PlanContext, from = WEEK, to = SUN) => countedItems(ctx, from, to);
const load = (ctx: PlanContext, series: 'planned' | 'logged' | 'forecast' = 'planned') => loadFor(items(ctx), WEEK, SUN, TZ, series);
const au = (ctx: PlanContext) => load(ctx).days.map((d) => d.au);
const withPrefs = (x: Partial<WeekPrefs>) => ({ planner: { windows: HOURS, week: { ...PREFS, ...x } } });
/** With the ratings of the load example. */
async function rated(over: Parameters<typeof sampleWeek>[0] = {}) {
  const ctx = await sampleWeek(over);
  const commitments = [football({ effort: 6, exceptions: { '2027-01-07': { effort: 5 } } }), match(SUN, '11:00', '12:30', { effort: 8 })];
  return { ...ctx, commitments, schedule: ctx.schedule.map((e) => ({ ...e, effort: EFFORTS[e.id] })), effort: effortBase(RATINGS, [], commitments) };
}
const where = (d: ReturnType<typeof buildDraft>) => d.actions.map((a) => [a.kind, a.to.name.replace(' (Intermediate)', ''), a.to.date, a.to.startTime, a.to.seconds / 60]);
const all = (d: ReturnType<typeof buildDraft>) => new Set(d.actions.map((a) => a.id));
const minutes = (ctx: PlanContext, week = WEEK) => weekState(ctx, week).spent / 60;
beforeAll(loadContent);

describe('expected effort', () => {
  const made = (a: number, b: number): Circuit => ({ id: 'x', name: 'x', tags: [], isFavorite: false, getReadySec: 10, restBetweenBlocksSec: 0, createdAt: 1, updatedAt: 1, blocks: [{ id: 'b', name: 'b', kind: 'main', rounds: 1, restBetweenExercisesSec: 20, restBetweenRoundsSec: 0, exercises: [
    { id: '1', exerciseId: 'ex_a', mode: 'time', durationSec: a, splitSides: false }, { id: '2', exerciseId: 'ex_b', mode: 'time', durationSec: b, splitSides: false }] }] } as Circuit);
  const ratings = (x: Record<string, number>, reviewed: Record<string, number> = {}): EffortRatings => ({ provisional: new Map(Object.entries(x)), reviewed: new Map(Object.entries(reviewed)) });

  it('weighs stations by their active seconds and needs 80% of them rated', () => {
    expect(catalogueEffort(made(40, 80), ratings({ a: 4, b: 7 }))).toEqual({ value: 6, source: 'stations', coverage: 1, provisional: true });
    expect(catalogueEffort(made(40, 80), ratings({ b: 7 })).value).toBeUndefined();
    expect(catalogueEffort(made(20, 80), ratings({ b: 7 }))).toMatchObject({ value: 7, coverage: 0.8 });
  });
  it('a reviewed score replaces the provisional one, and a whole-workout value beats both', () => {
    expect(catalogueEffort(made(40, 80), ratings({ a: 4, b: 7 }, { a: 1, b: 1 }))).toEqual({ value: 1, source: 'stations', coverage: 1 });
    expect(catalogueEffort(made(40, 80), { ...ratings({ a: 4, b: 7 }), workouts: new Map([['x', 9]]) })).toMatchObject({ value: 9, source: 'curated' });
  });
  it('takes the middle of your latest ratings once there are three of about the same length', () => {
    const r = (effort: number, k: number, seconds = 600) => ({ key: 'w', seconds, effort, at: k });
    expect(historyEffort('w', 600, [r(5, 1), r(8, 2), r(6, 3)])).toEqual({ value: 6, source: 'history', count: 3 });
    expect(historyEffort('w', 600, [r(5, 1), r(8, 2)])).toBeUndefined();
    expect(historyEffort('w', 600, [r(5, 1), r(8, 2), r(6, 3, 900)])).toBeUndefined();
    expect(historyEffort('w', 600, [1, 1, 9, 9, 9, 9, 9].map((e, k) => r(e, k)))).toMatchObject({ value: 9, count: 5 });
  });
  it('compares only the same exercises and amounts, and not the level', async () => {
    const { circuits } = await loadContent();
    const c = circuits.get(MON)!;
    const sec = 900;
    const done = (k: number, rpe: number, snap = c): WorkoutSession => ({ id: `s${k}`, circuitId: MON, circuitSnapshot: snap, startedAt: k, endedAt: k, activeDurationMs: sec * 1000, endedEarly: false, sets: [], rpe, createdAt: k, updatedAt: k });
    const sessions = [done(1, 3), done(2, 2), done(3, 3)];
    expect(workoutEffort(c, sec, effortBase(RATINGS, sessions, []))).toMatchObject({ value: 3, source: 'history' });
    expect(workoutEffort({ ...c, difficulty: 'advanced' }, sec, effortBase(RATINGS, sessions, []))).toMatchObject({ value: 3, source: 'history' });
    expect(workoutEffort({ ...c, blocks: [{ ...c.blocks[0], rounds: 2 }] }, sec, effortBase(RATINGS, sessions, [])).source).toBe('stations');
    expect(workoutEffort(c, sec, effortBase(RATINGS, sessions, [], false)).source).toBe('stations');
    expect(workoutEffort(c, sec, effortBase(RATINGS, sessions.map((s) => ({ ...s, endedEarly: true })), [])).source).toBe('stations');
  });
  it('knows a proposed score for every built-in exercise', async () => {
    const { exMap } = await loadContent();
    expect([...exMap.keys()].filter((id) => !RATINGS.provisional.has(id.replace(/^ex_/, '')))).toEqual([]);
    for (const v of RATINGS.provisional.values()) expect(Number.isInteger(v) && v >= 0 && v <= 10).toBe(true);
  });
  it('has the bands of the prompt', () => {
    expect([0, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(bandOf)).toEqual(['veryLight', 'veryLight', 'light', 'light', 'moderate', 'moderate', 'hard', 'hard', 'veryHard', 'veryHard']);
  });
});

describe('training load', () => {
  it('adds the sample week up to 2,379 AU', async () => {
    const ctx = await rated();
    const l = load(ctx);
    expect(au(ctx)).toEqual([90, 720, 0, 600, 144, 105, 720]);
    expect([l.au, l.appAu, l.top, l.rated, l.n, l.ratedSeconds / 60]).toEqual([2379, 339, 8, 8, 8, 384]);
    expect([l.days[1].top, l.days[6].top, l.days[4].top]).toEqual([6, 8, 7]);
  });
  it('changes one practice without touching the series', async () => {
    const ctx = await rated();
    const [c] = editCommitment(ctx.commitments[0], '2027-01-05', { effort: 8 }, 'this', 2);
    const next = { ...ctx, commitments: [c, ctx.commitments[1]] };
    expect([load(next).days[1].au, load(next).au, load(next).days[3].au, minutes(next)]).toEqual([960, 2619, 600, 384]);
    expect(loadFor(items(next, '2027-01-12', '2027-01-12'), '2027-01-12', '2027-01-12', TZ).au).toBe(720);
  });
  it('keeps unknown apart from zero and from rest', async () => {
    const ctx = await rated();
    const set = (effort?: number) => load({ ...ctx, commitments: [football({ effort, exceptions: { '2027-01-07': { effort: 5 } } }), ctx.commitments[1]] });
    expect([set().au, set().rated, set().n, set().ratedSeconds / 60, set().days[1].top]).toEqual([1659, 7, 8, 264, undefined]);
    expect([set(0).au, set(0).rated, set(0).ratedSeconds / 60, set(0).days[1].top]).toEqual([1659, 8, 384, 0]);
    expect([set(0).days[2].n, set(0).days[2].top]).toEqual([0, undefined]);
  });
  it('forecasts with what was logged and keeps the plan as it was', async () => {
    const ctx = await rated();
    const plan = { effort: 6, seconds: 7200 };
    const log = logCommitment(ctx.commitments[0], '2027-01-05', { minutes: 105, effort: 8, plan }, 2);
    const mon = ctx.schedule.find((e) => e.id === 'mon')!;
    const session = { id: 's', circuitId: MON, circuitSnapshot: ctx.circuits.get(MON)!, startedAt: mon.startUtc!, endedAt: mon.startUtc! + 900_000, activeDurationMs: 900_000, endedEarly: false, sets: [], rpe: 6, plan: { effort: 6, seconds: 900 }, createdAt: 1, updatedAt: 1 } as WorkoutSession;
    const after: PlanContext = { ...ctx, now: zonedToUtc('2027-01-05', '21:30', TZ), sessions: [session], commitments: [log, ctx.commitments[1]], schedule: ctx.schedule.map((e) => (e.id === 'mon' ? { ...e, status: 'completed', completedSessionId: 's' } : e)) };
    expect([load(after, 'logged').days[1].au, load(after, 'forecast').au, load(after).au, minutes(after)]).toEqual([840, 2499, 2379, 384]);
    // A later change of the usual effort doesn't rewrite what was planned then.
    const [changed] = editCommitment(log, '2027-01-05', { effort: 2 }, 'all', 3);
    expect(load({ ...after, commitments: [changed, ctx.commitments[1]] }).days[1].au).toBe(720);
    // Without a rating it is done, and its load stays open.
    const open = logCommitment(ctx.commitments[0], '2027-01-05', { minutes: 105, plan }, 2);
    expect(load({ ...after, commitments: [open, ctx.commitments[1]] }, 'forecast')).toMatchObject({ rated: 7, n: 8 });
  });
  it('splits a session over midnight and rates both parts alike', () => {
    const start = zonedToUtc('2027-01-05', '23:30', TZ);
    const i = { id: 'n', source: 'external', status: 'planned', date: '2027-01-05', start, end: start + 3_600_000, seconds: 3600, plan: { effort: 6, seconds: 3600 }, tags: [] } as unknown as PlanItem;
    const l = loadFor([i], '2027-01-05', '2027-01-06', TZ);
    expect([l.days.map((d) => d.au), l.days.map((d) => d.top), l.n]).toEqual([[180, 180], [6, 6], 1]);
  });
  it('counts a whole 20 minute circuit with its breaks', async () => {
    const ctx = await sampleWeek();
    const c = [...ctx.circuits.values()].find((x) => x.id.startsWith('tpl_la40-') && snapshotOf(x, ctx.exMap).seconds === 1200)!;
    expect([...activeSeconds(c).values()].reduce((a, b) => a + b, 0)).toBe(640);
    const one = { ...ctx, commitments: [], schedule: [entry(await loadContent(), 'a', c.id, WEEK, '07:00', { effort: 6 })] };
    expect(load(one).au).toBe(120);
  });
});

describe('the sample week', () => {
  it('has 384 minutes, one wish not kept and two open targets', async () => {
    const ctx = await sampleWeek();
    const s = weekState(ctx, WEEK);
    expect([s.spent / 60, s.stats.app.sec / 60, s.stats.external.sec / 60, s.targets.map((x) => `${x.type} ${x.have}/${x.n}`)]).toEqual([384, 54, 330, ['strength 2/2', 'mobility 0/1', 'core 0/1']]);
    expect([s.stats.byLevel.beginner, s.stats.byLevel.intermediate, s.stats.byLevel.advanced]).toEqual([{ n: 1, sec: 480 }, { n: 3, sec: 2280 }, { n: 1, sec: 480 }]);
    expect(issuesOf(weekView(ctx, WEEK))).toMatchObject([{ item: { id: 'sat' }, reason: { kind: 'match', gapSec: 24.75 * 3600, hours: 30 } }]);
  });
  it('shows the three Friday workouts as one group', async () => {
    const ctx = await sampleWeek();
    const g = clusters(items(ctx));
    expect(g.map((x) => x.map((i) => i.id))).toEqual([['fri1', 'fri2', 'fri3']]);
    expect(groupFacts(g[0])).toEqual({ from: '06:00', to: '06:28', seconds: 1440, gaps: 240, type: 'agility', name: 'Quick Feet Around the Box' });
    const gone = { ...ctx, schedule: ctx.schedule.filter((e) => e.id !== 'fri3') };
    expect(groupFacts(clusters(items(gone))[0])).toMatchObject({ to: '06:18', seconds: 960 });
    expect(clusters(items({ ...ctx, schedule: ctx.schedule.filter((e) => e.id !== 'fri2') }))).toEqual([]);
  });
  it('proposes the reference plan: one move and two additions, 409 minutes', async () => {
    const ctx = await sampleWeek();
    const d = buildDraft(ctx, [WEEK], { fill: true });
    expect(where(d)).toEqual([['move', 'Dumbbell Squat and Hinge', '2027-01-08', '10:00', 15], ['add', 'Hip Rotation Flow', '2027-01-09', '10:00', 10], ['add', 'Plank Strength', '2027-01-09', '09:45', 15]]);
    const e = evaluateDraft(ctx, d, all(d));
    expect([e.ok, e.weeks[0].before.spent / 60, e.weeks[0].after.spent / 60, e.weeks[0].issues]).toEqual([true, 384, 409, []]);
    expect(minutes(ctx)).toBe(384);
    expect(buildDraft(ctx, [WEEK], { fill: true }).actions).toEqual(d.actions);
  });
  it('names what an addition needs when the move is left out', async () => {
    const ctx = await sampleWeek();
    const d = buildDraft(ctx, [WEEK], { fill: true });
    const [move, flow] = d.actions;
    const e = evaluateDraft(ctx, d, new Set([flow.id]));
    expect(e.ok).toBe(false);
    expect(e.blocks).toMatchObject([{ kind: 'clash', action: { id: flow.id }, with: { id: 'sat' }, needs: { id: move.id } }]);
    expect(evaluateDraft(ctx, d, new Set([move.id]))).toMatchObject({ ok: true, weeks: [{ after: { spent: 384 * 60 } }] });
  });
  it('finds a ten minute workout for Monday: 404 minutes', async () => {
    const ctx = await sampleWeek();
    const d = buildDraft(ctx, [WEEK], { scenario: { is: 'less', date: WEEK, max: 10 }, fill: true });
    expect(where(d)[0]).toEqual(['swap', 'Dumbbell Push and Pull', WEEK, '07:00', 10]);
    expect(evaluateDraft(ctx, d, all(d)).weeks[0].after.spent / 60).toBe(404);
  });
  it('finds room for a lost Monday and leaves football, rest and the match alone', async () => {
    const ctx = await sampleWeek();
    const d = buildDraft(ctx, [WEEK], { scenario: { is: 'lost', date: WEEK } });
    const mon = d.actions.find((a) => a.from?.id === 'mon')!;
    expect(mon.kind).toBe('move');
    expect([WEEK, '2027-01-06', SUN]).not.toContain(mon.to.date);
    expect(d.actions.every((a) => a.from?.source === 'app')).toBe(true);
    const full = { ...ctx, cal: { ...ctx.cal, planner: { ...ctx.cal.planner, windows: [{ days: [0], from: '06:00', to: '21:30' }] } } };
    expect(buildDraft(full, [WEEK], { scenario: { is: 'lost', date: WEEK } }).actions).toEqual([]);
  });
  it('leaves a locked workout where it is and still helps with the rest', async () => {
    const ctx = await sampleWeek();
    const locked = { ...ctx, schedule: ctx.schedule.map((e) => (e.id === 'sat' ? { ...e, locked: true } : e)) };
    expect(issuesOf(weekView(locked, WEEK))[0]).toMatchObject({ item: { id: 'sat' }, hold: 'locked' });
    const d = buildDraft(locked, [WEEK], { fill: true });
    expect(d.actions.map((a) => a.kind)).toEqual(['add', 'add']);
    expect(evaluateDraft(locked, d, all(d)).ok).toBe(true);
  });
  it('keeps room for the other target when time is short, and says why when nothing fits', async () => {
    const tight = await sampleWeek(withPrefs({ budgetMin: 384 + 16 }));
    const eight = new Map([...tight.circuits].filter(([id]) => [MON, SAT, lib('quick-feet-around-the-box-intermediate')].includes(id)));
    const real = [...tight.circuits.values()];
    const short = (type: string, sec: number, id: string) => { const c = real.find((x) => x.id.startsWith('tpl_la40-') && snapshotOf(x, tight.exMap).type === type && snapshotOf(x, tight.exMap).level === 'intermediate')!; const b = c.blocks[0]; return { ...c, id, templateKey: id, getReadySec: sec - 40, finishSec: 0, blocks: [{ ...b, rounds: 1, exercises: [b.exercises[0]] }] } as Circuit; };
    for (const c of [short('mobility', 480, 'm8'), short('mobility', 900, 'm15'), short('core', 480, 'c8')]) eight.set(c.id, c);
    const d = buildDraft({ ...tight, circuits: eight }, [WEEK], { fill: true });
    expect(d.actions.filter((a) => a.kind === 'add').map((a) => a.to.entry!.workoutId)).toEqual(['m8', 'c8']);
    const none = await sampleWeek(withPrefs({ budgetMin: 384 + 6 }));
    expect(buildDraft(none, [WEEK], { fill: true }).unmet).toMatchObject([{ why: 'noTime', leftSec: 360 }, { why: 'noTime' }]);
    const bare = await sampleWeek(withPrefs({ gear: [] }));
    for (const a of buildDraft(bare, [WEEK], { fill: true }).actions.filter((x) => x.kind === 'add')) expect(a.to.equipment.filter((k) => k !== 'bodyweight')).toEqual([]);
  });
  it('allows no addition over the budget, and removes nothing by itself', async () => {
    const ctx = await sampleWeek(withPrefs({ budgetMin: 300 }));
    const d = buildDraft(ctx, [WEEK], { fill: true });
    expect(d.actions.map((a) => a.kind)).toEqual(['move']);
    expect(d.unmet.map((u) => u.why)).toEqual(['overBudget', 'overBudget']);
    expect(evaluateDraft(ctx, d, all(d)).ok).toBe(true);
  });
  it('offers a make-up only when asked, and once', async () => {
    const ctx = { ...await sampleWeek(), now: zonedToUtc('2027-01-05', '08:00', TZ) };
    expect(buildDraft(ctx, [WEEK]).actions.some((a) => a.from?.id === 'mon')).toBe(false);
    const d = buildDraft(ctx, [WEEK], { scenario: { is: 'missed', id: 'mon' } });
    expect(d.actions).toMatchObject([{ kind: 'add', op: { copyOf: 'makeup:mon', workoutId: MON } }]);
    const after = { ...ctx, schedule: [...ctx.schedule, ...previewChanges(ctx, [d.actions[0].op]).rows] };
    expect(buildDraft(after, [WEEK], { scenario: { is: 'missed', id: 'mon' } }).actions).toEqual([]);
  });
});

describe('time before a game', () => {
  const only = async (workoutEnd: number, game: Commitment, prefs: Partial<WeekPrefs> = {}) => {
    const c = await loadContent();
    const ctx = await sampleWeek({ planner: { week: { ...PREFS, matchDayClear: false, ...prefs } } });
    const sec = snapshotOf(c.circuits.get(SAT)!, c.exMap).seconds;
    const e = entry(c, 'x', SAT, '2027-01-01', '10:00');
    const start = workoutEnd - sec * 1000;
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(start);
    const ctx2 = { ...ctx, now: 0, schedule: [{ ...e, date, startUtc: start }], commitments: [game] };
    return issuesOf(weekView(ctx2, plusDays(date, -((new Date(`${date}T12:00Z`).getUTCDay() + 6) % 7)))).map((i) => i.reason.kind);
  };
  it('exactly 30 hours is enough, one second less is not', async () => {
    const game = match(SUN, '11:00', '12:30');
    const kick = zonedToUtc(SUN, '11:00', TZ);
    expect(await only(kick - 30 * 3_600_000, game, { matchHours: 30 })).toEqual([]);
    expect(await only(kick - 30 * 3_600_000 + 1000, game)).toEqual(['match']);
    expect(await only(kick, game, { matchHours: 0 })).toEqual([]);
    expect(await only(kick + 60_000, game, { matchHours: 0 })).toEqual(['overlap']);
  });
  it('sees a Monday game from the week before', async () => {
    const kick = zonedToUtc('2027-01-11', '18:00', TZ);
    expect(await only(kick - 29 * 3_600_000, match('2027-01-11', '18:00', '19:30'))).toEqual(['match']);
  });
  it('counts real hours when the clocks change', async () => {
    for (const day of ['2027-03-28', '2027-10-31']) {
      const kick = zonedToUtc(day, '14:00', TZ);
      expect(await only(kick - 30 * 3_600_000, match(day, '14:00', '15:30'))).toEqual([]);
      expect(await only(kick - 30 * 3_600_000 + 1000, match(day, '14:00', '15:30'))).toEqual(['match']);
    }
  });
  it('asks for a time instead of guessing midnight', async () => {
    const ctx = await sampleWeek();
    const loose = { ...ctx, schedule: ctx.schedule.map((e) => (e.id === 'sat' ? { ...e, startTime: undefined, startUtc: undefined, allDay: true } : e)) };
    expect(issuesOf(weekView(loose, WEEK))).toMatchObject([{ reason: { kind: 'timeNeeded' } }]);
    expect(minutes(loose)).toBe(384);
  });
});

describe('effort in proposals', () => {
  it('moving keeps the week’s load, adding raises it', async () => {
    const ctx = await rated();
    const d = buildDraft(ctx, [WEEK], { fill: true });
    const rate = (effort: Record<string, number>) => ({ ...d, actions: d.actions.map((a) => a) , effort });
    expect(rate({}).actions).toHaveLength(3);
    const e = evaluateDraft(ctx, d, new Set([d.actions[0].id]));
    expect([e.weeks[0].loadAfter.au, e.weeks[0].loadAfter.days[4].au, e.weeks[0].loadAfter.days[5].au]).toEqual([2379, 249, 0]);
    // With the reference ratings for the two additions: core 5, mobility 2.
    const rows = previewChanges(ctx, d.actions.map((a) => a.op)).rows.map((r) => (r.id === 'sat' ? r : { ...r, effort: r.startTime === '09:45' ? 5 : 2 }));
    const after = { ...ctx, schedule: [...ctx.schedule.filter((x) => x.id !== 'sat'), ...rows] };
    expect([load(after).days[5].au, load(after).au, minutes(after)]).toEqual([95, 2474, 409]);
  });
  it('flags hard work before a match; shorter at the same effort is not lighter', async () => {
    const ctx = await rated(withPrefs({ matchEffort: 5, matchTypes: [] }));
    expect(issuesOf(weekView(ctx, WEEK))).toMatchObject([{ item: { id: 'sat' }, reason: { kind: 'matchEffort', effort: 7, max: 5 } }]);
    const d = buildDraft(ctx, [WEEK]);
    for (const a of d.actions) if (a.kind === 'swap') expect(a.to.plan!.effort!).toBeLessThanOrEqual(5); else expect(a.to.date < '2027-01-09').toBe(true);
    expect(d.actions).toHaveLength(1);
    const locked = { ...ctx, schedule: ctx.schedule.map((e) => (e.id === 'sat' ? { ...e, locked: true } : e)) };
    expect(buildDraft(locked, [WEEK]).actions).toEqual([]);
    const off = await rated(withPrefs({ matchTypes: [] }));
    expect(issuesOf(weekView(off, WEEK))).toEqual([]);
  });
  it('says unverified when the effort is not known', async () => {
    const ctx = await rated(withPrefs({ matchEffort: 5, matchTypes: [] }));
    const blank = { ...ctx, schedule: ctx.schedule.map((e) => (e.id === 'sat' ? { ...e, effort: undefined, est: { source: 'none' as const } } : e)) };
    expect(issuesOf(weekView(blank, WEEK))).toMatchObject([{ reason: { kind: 'unverified' } }]);
  });
  it('counts hard days in a row across Sunday and Monday', async () => {
    const ctx = await rated(withPrefs({ hardRun: 1, matchTypes: [], matchDayClear: false }));
    const c = await loadContent();
    const next = { ...ctx, schedule: [...ctx.schedule.filter((e) => e.id !== 'sat'), entry(c, 'after', MON, '2027-01-11', '07:00', { effort: 7 })] };
    expect(issuesOf(weekView(next, '2027-01-11')).filter((i) => !i.hold)).toMatchObject([{ item: { id: 'after' }, reason: { kind: 'hardRun', days: 2, max: 1 } }]);
  });
});

describe('four weeks', () => {
  async function four() {
    const c = await loadContent();
    const one = await sampleWeek();
    return context(c, {
      schedule: [...one.schedule, entry(c, 'a', lib('plank-lines-intermediate'), at(7), '07:00'), entry(c, 'b', lib('15-minute-full-body-intermediate'), at(9), '18:00'), entry(c, 'c', lib('hip-rotation-flow-beginner'), at(14), '07:00')],
      commitments: [football(), match(at(6), '11:00', '12:30'), match(at(20), '11:00', '12:30'), match(at(26), '15:00', '16:30')], restDates: Object.fromEntries([2, 11, 16, 23].map((n) => [at(n), true])),
    });
  }
  const weeks = [0, 7, 14, 21].map(at);
  const sum = (e: ReturnType<typeof evaluateDraft>, k: 'before' | 'after') => e.weeks.reduce((n, w) => n + w[k].spent, 0) / 60;
  it('starts from 21 h 57 min and proposes 13 changes that all fit together', async () => {
    const ctx = await four();
    const d = buildDraft(ctx, weeks, { fill: true });
    const e = evaluateDraft(ctx, d, all(d));
    expect([sum(e, 'before'), d.actions.length, d.unmet, e.ok]).toEqual([1317, 13, [], true]);
    for (const w of e.weeks) { expect(w.after.spent).toBeLessThanOrEqual(420 * 60); expect(w.issues).toEqual([]); }
  });
  it('a week left out keeps its minutes and its load', async () => {
    const ctx = await four();
    const d = buildDraft(ctx, weeks, { fill: true });
    const whole = evaluateDraft(ctx, d, all(d));
    const e = evaluateDraft(ctx, d, new Set(d.actions.filter((a) => a.week !== WEEK).map((a) => a.id)));
    expect(e.weeks[0].after.spent / 60).toBe(384);
    expect(e.weeks[0].loadAfter.au).toBe(e.weeks[0].loadBefore.au);
    expect(sum(whole, 'after') - sum(e, 'after')).toBeCloseTo(25);
  });
  it('asked again after applying, it adds nothing twice', async () => {
    const ctx = await four();
    const rows = previewChanges(ctx, buildDraft(ctx, weeks, { fill: true }).actions.map((a) => a.op)).rows;
    const ids = new Set(rows.map((r) => r.id));
    expect(buildDraft({ ...ctx, schedule: [...ctx.schedule.filter((e) => !ids.has(e.id)), ...rows] }, weeks, { fill: true }).actions).toEqual([]);
  });
});

describe('muscle map', () => {
  it('maps the Friday workouts and leaves football out', async () => {
    const ctx = await sampleWeek();
    const x = exposure(items(ctx), (i) => ctx.circuits.get(i.entry!.workoutId), ctx.exMap);
    expect([x.cells.thighs['2027-01-08'].seconds, x.cells.calves['2027-01-08'].seconds]).toEqual([600, 360]);
    expect([x.mapped, x.app, x.external]).toEqual([5, 5, 3]);
    expect(x.cells.thighs['2027-01-05']).toBeUndefined();
    const blind = exposure(items(ctx), () => undefined, ctx.exMap);
    expect([blind.mapped, blind.app]).toEqual([0, 5]);
  });
});
describe('what a proposal may use and touch', () => {
  it('offers no draft, no deleted workout and none of a name alone', async () => {
    const ctx = await sampleWeek();
    const first = buildDraft(ctx, [WEEK], { fill: true }).actions.filter((a) => a.kind === 'add').map((a) => a.to.entry!.workoutId);
    const circuits = new Map(ctx.circuits);
    circuits.set(first[0], { ...circuits.get(first[0])!, isDraft: true });
    circuits.set(first[1], { ...circuits.get(first[1])!, deletedAt: 1 });
    const next = buildDraft({ ...ctx, circuits }, [WEEK], { fill: true }).actions.map((a) => a.to.entry!.workoutId);
    for (const id of first) expect(next).not.toContain(id);
  });
  it('leaves done, skipped and past workouts where they are, and a skipped one frees its time', async () => {
    const ctx = await sampleWeek();
    const status = (id: string, x: object) => ({ ...ctx, schedule: ctx.schedule.map((e) => (e.id === id ? { ...e, ...x } : e)) });
    for (const x of [{ status: 'completed' as const, completedSessionId: 's' }, { status: 'skipped' as const }]) expect(buildDraft(status('sat', x), [WEEK]).actions).toEqual([]);
    const late = { ...ctx, now: zonedToUtc('2027-01-09', '10:05', TZ) };
    expect(buildDraft(late, [WEEK]).actions).toEqual([]);
    expect(minutes(status('sat', { status: 'skipped' }))).toBe(369);
  });
  it('gives the same answer to the same question', async () => {
    const ctx = await sampleWeek();
    const weeks = [0, 7, 14, 21].map(at);
    const strip = (d: ReturnType<typeof buildDraft>) => JSON.stringify(d);
    expect(strip(buildDraft(ctx, weeks, { fill: true }))).toBe(strip(buildDraft(ctx, weeks, { fill: true })));
  });
  it('says so when there is no room left, and removes nothing', async () => {
    const ctx = await sampleWeek({ planner: { windows: [], week: { ...PREFS }, overrides: undefined } });
    const shut = { ...ctx, cal: { ...ctx.cal, planner: { windows: [{ days: [], from: '06:00', to: '07:00' }], week: PREFS } } } as PlanContext;
    const d = buildDraft(shut, [WEEK], { scenario: { is: 'lost', date: WEEK }, fill: true });
    expect(d.actions).toEqual([]);
    expect(d.unmet.map((u) => u.why)).toEqual(['noSlot', 'noSlot']);
    const e = evaluateDraft(shut, d, new Set());
    expect(e.ops).toEqual([]);
    expect(e.weeks[0].issues.some((i) => i.item.id === 'mon')).toBe(true);
  });
  it('never brings in equipment you don’t have', async () => {
    const ctx = { ...(await sampleWeek()) };
    const bare = { ...ctx, cal: { ...ctx.cal, ...withPrefs({ gear: [] }) } };
    for (const a of buildDraft(bare, [WEEK], { fill: true }).actions.filter((x) => x.kind === 'add')) expect(a.to.equipment.filter((k) => k !== 'none' && k !== 'bodyweight')).toEqual([]);
  });
});

describe('counting', () => {
  it('a workout meets a general target and one of its level, and still counts once in the week', async () => {
    const ctx = await sampleWeek();
    const s = weekState({ ...ctx, cal: { ...ctx.cal, ...withPrefs({ targets: [{ type: 'strength', n: 2 }, { type: 'strength', level: 'intermediate', n: 1 }] }) } }, WEEK);
    expect(s.targets.map((x) => x.have)).toEqual([2, 2]);
    expect(s.stats.app).toMatchObject({ n: 5, sec: 54 * 60 });
  });
  it('limits only LevelApp when asked, and still says the whole time', async () => {
    const ctx = await sampleWeek();
    const s = weekState({ ...ctx, cal: { ...ctx.cal, ...withPrefs({ budgetApp: true, budgetMin: 60 }) } }, WEEK);
    expect([s.spent, s.stats.sec]).toEqual([54 * 60, 384 * 60]);
  });
  it('a group allows five minutes between workouts, not six', async () => {
    const ctx = await sampleWeek();
    const c = await loadContent();
    const shifted = (time: string) => clusters(items({ ...ctx, schedule: ctx.schedule.map((e) => (e.id === 'fri3' ? entry(c, 'fri3', e.workoutId, e.date, time) : e)) }))[0].length;
    expect([shifted('06:23'), shifted('06:24')]).toEqual([3, 2]);
  });
  it('has the levels of the sample week', async () => {
    const { byLevel } = weekState(await sampleWeek(), WEEK).stats;
    expect([byLevel.beginner, byLevel.intermediate, byLevel.advanced].map((x) => [x.n, x.sec / 60])).toEqual([[1, 8], [3, 38], [1, 8]]);
  });
  it('splits four weeks at the year and at midnight without counting anything twice', async () => {
    const ctx = await sampleWeek();
    const late = { ...ctx, commitments: [...ctx.commitments, match('2027-01-03', '23:00', '01:00')] };
    const weeks = ['2026-12-28', WEEK].map((w) => weekState(late, w));
    expect(weeks.map((w) => w.stats.external.sec / 60)).toEqual([240 + 60, 330 + 60]);
    expect(weeks.reduce((n, w) => n + w.stats.external.n, 0)).toBe(2 + 3 + 1);
  });
  it('a workout without known exercises is not mapped, and not zero', async () => {
    const ctx = await sampleWeek();
    const x = exposure(items(ctx), (i) => (i.id === 'mon' ? undefined : ctx.circuits.get(i.entry!.workoutId)), ctx.exMap);
    expect([x.mapped, x.app, x.external]).toEqual([4, 5, 3]);
    expect(Object.values(x.cells).every((c) => c[WEEK] === undefined)).toBe(true);
  });
});

it('the fixture stands before the week it is about', () => expect(NOW).toBeLessThan(zonedToUtc(WEEK, '00:00', TZ)));
