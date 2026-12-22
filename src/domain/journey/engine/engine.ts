// The progression engine: the only place that decides what is done, unlocked and next in a guided journey.
// Pure functions. Progress is never stored: it is replayed from finished workouts and test results in the order
// they happened, so saving twice, deleting a workout or a late sync can't leave a wrong unlock behind.
import type { Difficulty, Journey, WorkoutSession } from '../../types';
import { isCompleted } from '../../history/stats';
import type { AdaptiveRules, Area, Assessment, ChallengeDef, Condition, JourneyDefinition, JourneyRun, MilestoneDef, ProgressionMode, TestDef, TrackDef, WorkoutStep } from './types';
import { DEFAULT_ADAPTIVE } from './types';
import { chosenLevel, paceOf, proposeLevel, proposePace, proposeSwap, swapsOf, type Proposal } from './adapt';
import { forkAreas, recommendTrack, trackFocus, type TrackWhy } from './tracks';
import { suggestPaths, type PathSuggestion } from './paths';

const RANKS: Difficulty[] = ['beginner', 'intermediate', 'advanced'];
export const rank = (l: Difficulty) => RANKS.indexOf(l);
const DAY = 86_400_000;

export type GuidedJourney = Journey & { run: JourneyRun };
export const isGuided = (j: Journey): j is GuidedJourney => !!j.run;

// ---------- tests ----------

export const reaches = (t: Pick<TestDef, 'lowerIsBetter'>, value: number, target: number) => (t.lowerIsBetter ? value <= target : value >= target);

export interface TestStanding {
  def: TestDef;
  /** Oldest first. */
  results: Assessment[];
  baseline?: Assessment;
  latest?: Assessment;
  best?: Assessment;
}

const live = (tests: Assessment[]) => tests.filter((a) => !a.deletedAt).sort((a, b) => a.at - b.at || a.createdAt - b.createdAt);

export function testStanding(def: TestDef, tests: Assessment[]): TestStanding {
  const results = live(tests).filter((a) => a.testId === def.id);
  const best = results.reduce<Assessment | undefined>((b, a) => (!b || (def.lowerIsBetter ? a.value < b.value : a.value > b.value) ? a : b), undefined);
  return { def, results, baseline: results[0], latest: results.at(-1), best };
}

export function levelOf(t: TestDef, value: number): Difficulty {
  if (t.kind === 'skill') return value ? 'advanced' : 'beginner';
  if (!t.levels) return 'beginner';
  return reaches(t, value, t.levels.advanced) ? 'advanced' : reaches(t, value, t.levels.intermediate) ? 'intermediate' : 'beginner';
}

export interface AreaStanding { area: Area; level?: Difficulty; tests: TestStanding[]; tested: number; at?: number }

/** Your level per area from the latest results; several tests of one area are averaged, rounded down. */
export function areaStandings(def: JourneyDefinition, tests: Assessment[]): AreaStanding[] {
  const areas = [...new Set(def.tests.flatMap((t) => (t.area && (t.levels || t.kind === 'skill') ? [t.area] : [])))];
  return areas.map((area) => {
    const list = def.tests.filter((t) => t.area === area && (t.levels || t.kind === 'skill')).map((t) => testStanding(t, tests));
    const done = list.filter((t) => t.latest);
    const avg = done.length ? Math.floor(done.reduce((a, t) => a + rank(levelOf(t.def, t.latest!.value)), 0) / done.length) : undefined;
    return { area, level: avg === undefined ? undefined : RANKS[avg], tests: list, tested: done.length, at: done.length ? Math.max(...done.map((t) => t.latest!.at)) : undefined };
  });
}

// ---------- replay ----------

interface Replay {
  /** When each step was done first, and how often. */
  steps: Map<string, { at: number; times: number }>;
  /** Workouts that count for a challenge, oldest first. */
  byChallenge: Map<string, { s: WorkoutSession; stepId: string }[]>;
  /** Workouts stopped before half of them was done. They count for nothing, but say something about difficulty. */
  stopped: { s: WorkoutSession; challengeId: string; stepId: string }[];
  milestones: Map<string, number>;
  challenges: Map<string, number>;
  tests: Assessment[];
  sessions: number;
}

/** What each mode asks for before a challenge counts as done. A new mode is one more entry. */
const MODE_GOAL: Record<ProgressionMode, (c: ChallengeDef) => Condition[]> = {
  sequential: (c) => { const n = c.steps.filter((s) => !s.optional).length; return [{ type: 'steps', count: Math.min(n, c.minWorkouts ?? n) }]; },
  milestone: (c) => [{ type: 'milestones', count: c.milestones.length }],
  adaptive: (c) => [{ type: 'workouts', count: c.minWorkouts ?? Math.max(3, c.steps.length) }],
};
export const goalsOf = (c: ChallengeDef): Condition[] => [...MODE_GOAL[c.mode](c), ...(c.complete ?? [])];

export interface ConditionState { cond: Condition; have: number; need: number; met: boolean; /** 0..1 */ part: number }

const average = (n: number[]) => (n.length ? n.reduce((a, x) => a + x, 0) / n.length : 0);

function check(cond: Condition, c: ChallengeDef, r: Replay, def: JourneyDefinition): ConditionState {
  const count = (have: number, need: number): ConditionState => ({ cond, have, need, met: have >= need, part: need > 0 ? Math.min(1, have / need) : 1 });
  switch (cond.type) {
    case 'steps': return count(c.steps.filter((s) => !s.optional && r.steps.has(s.id)).length, cond.count);
    case 'workouts': return count(r.byChallenge.get(c.id)?.length ?? 0, cond.count);
    case 'milestones': {
      // The way to the running target counts too, so the bar moves between targets.
      const now = c.milestones.find((m) => !r.milestones.has(m.id));
      const s = count(c.milestones.length - c.milestones.filter((m) => !r.milestones.has(m.id)).length, cond.count);
      return s.met || !now ? s : { ...s, part: Math.min(1, (s.have + average(now.conditions.map((x) => check(x, c, r, def).part))) / cond.count) };
    }
    case 'improved': return count(def.tests.map((t) => testStanding(t, r.tests)).filter((s) => s.best && s.best.value !== s.baseline!.value).length, cond.count);
    case 'challenge': return count(r.challenges.has(cond.challengeId) ? 1 : 0, 1);
    case 'level': {
      const a = areaStandings(def, r.tests).find((x) => x.area === cond.area);
      const have = a?.level ? rank(a.level) : -1;
      const met = have >= rank(cond.level);
      return { cond, have, need: rank(cond.level), met, part: met ? 1 : 0 };
    }
    case 'test': {
      const t = def.tests.find((x) => x.id === cond.testId);
      if (!t) return { cond, have: 0, need: cond.target, met: false, part: 0 };
      const { baseline, best } = testStanding(t, r.tests);
      if (!best) return { cond, have: 0, need: cond.target, met: false, part: 0 };
      const met = reaches(t, best.value, cond.target);
      const span = cond.target - baseline!.value;
      return { cond, have: best.value, need: cond.target, met, part: met ? 1 : span ? Math.max(0, Math.min(1, (best.value - baseline!.value) / span)) : 0 };
    }
  }
}

/** The challenges on this person's way, in order. An adaptive journey has none until a path was accepted. */
export function route(j: GuidedJourney): ChallengeDef[] {
  const { def } = j.run;
  if (def.path === 'fixed') return def.challenges;
  return (j.path?.ids ?? []).flatMap((id) => def.challenges.find((c) => c.id === id) ?? []);
}

/** Conditions that open a challenge: the ones before it, plus its own. */
function gates(c: ChallengeDef, way: ChallengeDef[]): Condition[] {
  const at = way.indexOf(c);
  const before = c.requires?.filter((id) => way.some((x) => x.id === id)) ?? (at > 0 ? [way[at - 1].id] : []);
  return [...before.map((challengeId): Condition => ({ type: 'challenge', challengeId })), ...(c.unlock ?? [])];
}
const isOpen = (c: ChallengeDef, way: ChallengeDef[], j: GuidedJourney, r: Replay) =>
  way.includes(c) && (!!j.opened?.includes(c.id) || r.challenges.has(c.id) || gates(c, way).every((g) => check(g, c, r, j.run.def).met));

const refsOf = (s: WorkoutStep) => [s.workout, ...(s.alternatives ?? [])];
const matches = (s: WorkoutStep, w: WorkoutSession, run: JourneyRun) =>
  refsOf(s).some((ref) => run.circuits.get(ref) === w.circuitId || (!!w.circuitSnapshot?.templateKey && ref === `tpl:${w.circuitSnapshot.templateKey}`));

/** The earliest mandatory workout that isn't done; workouts after it wait. */
const frontier = (c: ChallengeDef, r: Replay) => c.steps.findIndex((s) => !s.optional && !r.steps.has(s.id));

function replay(j: GuidedJourney, sessions: WorkoutSession[]): Replay {
  const { def } = j.run;
  const way = route(j);
  const r: Replay = { steps: new Map(), byChallenge: new Map(), stopped: [], milestones: new Map(), challenges: new Map(), tests: [], sessions: 0 };
  // One workout is one event, however often it was saved.
  const mine = [...new Map(sessions.filter((s) => !s.deletedAt && s.journeyId === j.id && isCompleted(s)).map((s) => [s.id, s])).values()];
  const events = [
    ...mine.map((s) => ({ at: s.endedAt, s })),
    ...live(j.run.tests).map((a) => ({ at: a.at, a })),
  ].sort((x, y) => x.at - y.at);

  const settle = (at: number) => {
    // A finished challenge can open the next one, whose goals may be met already: repeat until nothing changes.
    for (let changed = true; changed;) {
      changed = false;
      for (const c of way) {
        if (r.challenges.has(c.id) || !isOpen(c, way, j, r)) continue;
        for (const [i, m] of c.milestones.entries()) {
          if (r.milestones.has(m.id) || (!c.anyOrder && i > 0 && !r.milestones.has(c.milestones[i - 1].id))) continue;
          if (m.conditions.length && m.conditions.every((x) => check(x, c, r, def).met)) { r.milestones.set(m.id, at); changed = true; }
        }
        if (goalsOf(c).every((g) => check(g, c, r, def).met)) { r.challenges.set(c.id, at); changed = true; }
      }
    }
  };

  for (const e of events) {
    if ('a' in e) r.tests.push(e.a);
    else {
      r.sessions++;
      const fits = way.flatMap((c) => c.steps.filter((s) => matches(s, e.s, j.run)).map((s) => ({ c, s })));
      const running = fits.filter((f) => isOpen(f.c, way, j, r) && !r.challenges.has(f.c.id));
      // The running challenge first, a workout still to do before a repeat, then an earlier challenge done again.
      const pick = running.find((f) => !r.steps.has(f.s.id)) ?? running[0] ?? fits.find((f) => r.challenges.has(f.c.id));
      if (pick) {
        const was = r.steps.get(pick.s.id);
        r.steps.set(pick.s.id, { at: was?.at ?? e.at, times: (was?.times ?? 0) + 1 });
        r.byChallenge.set(pick.c.id, [...(r.byChallenge.get(pick.c.id) ?? []), { s: e.s, stepId: pick.s.id }]);
      }
    }
    settle(e.at);
  }
  for (const s of new Map(sessions.filter((x) => !x.deletedAt && x.journeyId === j.id && !isCompleted(x)).map((x) => [x.id, x])).values()) {
    const fits = way.flatMap((c) => c.steps.filter((x) => matches(x, s, j.run)).map((x) => ({ s, challengeId: c.id, stepId: x.id })));
    const pick = fits.find((f) => !r.challenges.has(f.challengeId));
    if (pick) r.stopped.push(pick);
  }
  return r;
}

// ---------- the answer ----------

/** Why something is recommended. Only facts from stored data; the words are in i18n. */
export type EngineWhy =
  | { kind: 'inOrder'; n: number; of: number }
  | { kind: 'supports'; milestone: string }
  | { kind: 'leastRecent' }
  | { kind: 'foundation'; tries: number }
  | { kind: 'level'; area: Area; level: Difficulty }
  | { kind: 'noTest'; area?: Area }
  | { kind: 'track'; track: string }
  | { kind: 'chosen' | 'adjusted'; level: Difficulty }
  | { kind: 'variety' | 'gear' | 'gearSkip' | 'needsGear' | 'swapped' }
  | { kind: 'fork' }
  | { kind: 'baseline' }
  | { kind: 'retest'; workouts: number }
  | { kind: 'reassess'; weeks: number }
  | { kind: 'untested'; done: number; of: number };

export type Next =
  | { kind: 'workout'; challengeId: string; stepId: string; workoutId: string; why: EngineWhy[] }
  | { kind: 'test'; testIds: string[]; challengeId?: string; why: EngineWhy[] }
  | { kind: 'path' }
  | { kind: 'track'; challengeId: string }
  | { kind: 'missing'; challengeId: string }
  | { kind: 'finish' };

export type StepStatus = 'done' | 'next' | 'open' | 'locked' | 'missing';
export interface StepState { def: WorkoutStep; status: StepStatus; workoutId?: string; alternatives: string[]; doneAt?: number; times: number;
  /** Started instead of its own workout: a swap you accepted, or a substitute you have the equipment for. */
  use?: string;
  /** Replaced by another workout of the challenge, so it isn't suggested. */
  away?: boolean;
}
export interface TrackState { def: TrackDef; chosen: boolean; recommended?: TrackWhy; /** Your workouts from it so far. */ workouts: number }
export interface MilestoneStateG { def: MilestoneDef; status: 'done' | 'current' | 'locked'; at?: number; conditions: ConditionState[];
  /** 0..1, the average of its conditions. */
  pct: number;
  /** Tests in a row, while it was the running target, that brought no better result. */
  stalled: number;
}
export interface ChallengeState {
  def: ChallengeDef;
  status: 'done' | 'current' | 'open' | 'locked';
  doneAt?: number;
  /** 0..1, the average of what it takes. */
  pct: number;
  goals: ConditionState[];
  /** What is missing before it opens. */
  gates: ConditionState[];
  steps: StepState[];
  milestones: MilestoneStateG[];
  workouts: number;
  /** Steps suggested now: those of the running target, or the easier ones when it doesn't come closer. */
  pool: string[];
  /** The ways through it, when it has several. */
  tracks: TrackState[];
  track?: TrackState;
  /** The area its level follows. */
  focus?: Area;
  /** Adaptive: the level suggested now and why. */
  level?: Difficulty;
  levelWhy: EngineWhy[];
}

export interface EngineState {
  challenges: ChallengeState[];
  /** Adaptive journeys: challenges that are not on your path. */
  offPath: ChallengeDef[];
  current?: ChallengeState;
  /** What to do now; undefined while paused or not started. */
  next?: Next;
  /** The workout to do now, also when a test comes first. */
  workout?: Extract<Next, { kind: 'workout' }>;
  pct: number;
  complete: boolean;
  completedAt?: number;
  workouts: { done: number; total: number };
  areas: AreaStanding[];
  /** A path to accept or decline; the first is the recommendation. Your path never changes by itself. */
  suggestions: PathSuggestion[];
  /** Changes that would suit you now, each with its reason. They wait for your yes. */
  proposals: Proposal[];
  /** Workouts a week you train at: recommended, or as agreed. */
  pace: number;
  /** Every path your tests allow, for changing it yourself at any time. */
  paths: PathSuggestion[];
}

/** Adaptive difficulty: the tested level, or the one you accepted or chose since that test. It never moves by itself. */
function adaptiveLevel(c: ChallengeDef, focus: Area | undefined, areas: AreaStanding[], j: GuidedJourney): { level: Difficulty; why: EngineWhy[]; since: number } {
  const a = areas.find((x) => x.area === focus);
  const since = a?.at ?? 0;
  const own = chosenLevel(j.adjustments ?? [], c.id, since);
  if (own) return { level: own.change.level, why: [{ kind: own.by === 'you' ? 'chosen' : 'adjusted', level: own.change.level }], since };
  const level: Difficulty = a?.level ?? c.level ?? 'beginner';
  return { level, why: a?.level && focus ? [{ kind: 'level', area: focus, level }] : [{ kind: 'noTest', area: focus }], since };
}

const RETEST_AFTER = 3;
/** Two tests in a row without a better result: more of the same won't do, so the easier workouts come first. */
export const STALLED_AFTER = 2;
const isStalled = (m: MilestoneStateG | undefined) => !!m && m.stalled >= STALLED_AFTER;

function stalled(m: MilestoneDef, since: number, j: GuidedJourney, r: Replay): number {
  return Math.max(0, ...m.conditions.map((x) => {
    const t = x.type === 'test' ? j.run.def.tests.find((y) => y.id === x.testId) : undefined;
    if (!t) return 0;
    let best: number | undefined;
    let n = 0;
    for (const a of testStanding(t, r.tests).results) {
      const better = best === undefined || (t.lowerIsBetter ? a.value < best : a.value > best);
      if (better) best = a.value;
      n = better || a.at <= since ? 0 : n + 1;
    }
    return n;
  }));
}

/** What to train for a target. */
function poolOf(c: ChallengeDef, m: MilestoneStateG | undefined): string[] {
  const easy = c.steps.filter((s) => s.foundation);
  if (isStalled(m) && easy.length) return easy.map((s) => s.id);
  const normal = c.steps.filter((s) => !s.foundation);
  const own = normal.filter((s) => m?.def.steps?.includes(s.id));
  return (own.length ? own : normal.length ? normal : c.steps).map((s) => s.id);
}

function challengeNext(c: ChallengeState, j: GuidedJourney, r: Replay, areas: AreaStanding[], now: number): { next: Next; workout?: Extract<Next, { kind: 'workout' }> } {
  const { lacking, favourites } = j.run.context ?? {};
  const lacks = (s: StepState) => !!lacking?.has(s.use ?? s.workoutId!);
  const gearWhy = (s: StepState): EngineWhy[] => (s.use ? [{ kind: swapsOf(j.adjustments ?? [], c.def.id).has(s.def.id) ? 'swapped' : 'gear' }] : lacks(s) ? [{ kind: 'needsGear' }] : []);
  const usable = c.steps.filter((s) => s.workoutId && s.status !== 'locked');
  const log = r.byChallenge.get(c.def.id) ?? [];
  const lastDone = (s: StepState) => log.filter((x) => x.stepId === s.def.id).at(-1)?.s.endedAt ?? 0;
  const go = (s: StepState | undefined, why: EngineWhy[]) => (s ? { kind: 'workout' as const, challengeId: c.def.id, stepId: s.def.id, workoutId: s.use ?? s.workoutId!, why: [...why, ...gearWhy(s)] } : undefined);
  const missing: Next = { kind: 'missing', challengeId: c.def.id };
  const test = (testIds: string[], why: EngineWhy[]): Next => ({ kind: 'test', testIds, challengeId: c.def.id, why });
  // For "better than your first result": tests you took and haven't improved yet, or all when there are none.
  const standings = j.run.def.tests.map((t) => testStanding(t, r.tests)).filter((t) => !t.best || t.best.value === t.baseline!.value);
  const improvable = standings.some((t) => t.best) ? standings.filter((t) => t.best) : standings;
  /** Tests an extra goal still waits for, once the workouts themselves are done. */
  const goalTests = c.goals.filter((g) => !g.met).flatMap((g) => (g.cond.type === 'test' ? [g.cond.testId] : g.cond.type === 'improved' ? improvable.map((t) => t.def.id) : g.cond.type === 'level' ? areas.find((a) => a.area === (g.cond as { area: Area }).area)?.tests.map((t) => t.def.id) ?? [] : []));
  // Workouts you have the equipment for, then what you did least, your favourites, and what was longest ago.
  const leastRecent = usable.filter((s) => !s.away).sort((a, b) => Number(lacks(a)) - Number(lacks(b)) || a.times - b.times || Number(!favourites?.has(a.workoutId!)) - Number(!favourites?.has(b.workoutId!)) || lastDone(a) - lastDone(b));
  if (!leastRecent.length) leastRecent.push(...usable);

  if (c.def.mode === 'sequential') {
    const todo = c.steps.find((s) => !s.def.optional && s.status !== 'done');
    if (todo && !todo.workoutId) return { next: missing };
    const goalLeft = c.goals.some((g) => !g.met && g.cond.type === 'steps');
    if (todo && goalLeft) { const w = go(todo, [{ kind: 'inOrder', n: c.steps.indexOf(todo) + 1, of: c.steps.length }])!; return { next: w, workout: w }; }
    const w = go(leastRecent[0], [{ kind: 'leastRecent' }]);
    if (!goalTests.length) return { next: w ?? missing, workout: w };
    const last = live(r.tests).filter((a) => goalTests.includes(a.testId)).at(-1)?.at ?? 0;
    // Testing again right after a test shows nothing new: train first.
    const since = log.filter((x) => x.s.endedAt > last).length;
    return { next: since || !w ? test(goalTests, [{ kind: 'retest', workouts: since }]) : w, workout: w };
  }

  if (c.def.mode === 'milestone') {
    const m = c.milestones.find((x) => x.status === 'current');
    const inPool = leastRecent.filter((s) => c.pool.includes(s.def.id));
    const pick = inPool[0] ?? leastRecent[0];
    const w = go(pick, m ? [...(isStalled(m) && pick?.def.foundation ? [{ kind: 'foundation', tries: m.stalled } as const] : []), { kind: 'supports', milestone: m.def.name }, ...(log.length ? [{ kind: 'leastRecent' } as const] : [])] : [{ kind: 'leastRecent' }]);
    const open = m?.conditions.filter((x) => !x.met) ?? [];
    const ids = [...new Set([...open.flatMap((x) => (x.cond.type === 'test' ? [x.cond.testId] : [])), ...(m ? [] : goalTests)])];
    const results = live(j.run.tests).filter((a) => ids.includes(a.testId));
    if (ids.some((id) => !results.some((a) => a.testId === id))) return { next: test(ids.filter((id) => !results.some((a) => a.testId === id)), [{ kind: 'baseline' }]), workout: w };
    const last = results.at(-1)?.at ?? 0;
    const since = log.filter((x) => x.s.endedAt > last).length;
    // Testing is the way forward when only a result is missing and there was enough training since the last one.
    if (ids.length && open.every((x) => x.cond.type === 'test') && (since >= RETEST_AFTER || !w)) return { next: test(ids, [{ kind: 'retest', workouts: since }]), workout: w };
    return { next: w ?? missing, workout: w };
  }

  if (c.tracks.length && !c.track) {
    // Which way suits you is for your tests to say, and after a finished challenge for newer ones.
    const own = forkAreas(c.def, areas);
    const tested = own.filter((a) => a.tested);
    if (tested.length < Math.min(2, own.length)) return { next: test(own.filter((a) => !a.tested).flatMap((a) => a.tests.map((t) => t.def.id)), [{ kind: 'untested', done: tested.length, of: own.length }]) };
    const before = Math.max(0, ...r.challenges.values());
    if (tested.length && tested.every((a) => a.at! <= before)) return { next: test(tested.flatMap((a) => a.tests.filter((t) => t.latest).map((t) => t.def.id)), [{ kind: 'fork' }]) };
    return { next: { kind: 'track', challengeId: c.def.id } };
  }
  const inTrack = leastRecent.filter((s) => c.pool.includes(s.def.id));
  const at = (s: StepState) => (s.def.level ? Math.abs(rank(s.def.level) - rank(c.level!)) : 0);
  const every = inTrack.length ? inTrack : leastRecent;
  // A workout of another level that you can do beats one you have no equipment for.
  const doable = every.filter((s) => !lacks(s));
  const options = doable.length ? doable : every;
  const skipped = Math.min(...options.map(at)) > Math.min(...every.map(at));
  const best = Math.min(...options.map(at));
  const fit = options.filter((s) => at(s) === best);
  // The same workout twice in a row is enough when there is another one close to your level.
  const lastTwo = log.slice(-2);
  const again = fit.length === 1 && lastTwo.length === 2 && lastTwo.every((x) => x.stepId === fit[0].def.id);
  const other = again ? options.filter((s) => s !== fit[0] && at(s) === best + 1).sort((a, b) => rank(a.def.level!) - rank(b.def.level!))[0] : undefined;
  const w = go(other ?? fit[0], [...(c.track ? [{ kind: 'track', track: c.track.def.name } as const] : []), ...c.levelWhy, ...(skipped ? [{ kind: 'gearSkip' } as const] : []), ...(other ? [{ kind: 'variety' } as const] : log.length && fit.length > 1 ? [{ kind: 'leastRecent' } as const] : [])]);
  const mine = areas.find((a) => a.area === c.focus);
  const weeks = { ...DEFAULT_ADAPTIVE, ...j.run.def.adaptive }.reassessWeeks;
  const enough = c.goals.every((g) => g.met || g.cond.type === 'test' || g.cond.type === 'level' || g.cond.type === 'improved');
  if (enough && goalTests.length && mine?.at !== undefined && !log.some((x) => x.s.endedAt > mine.at!)) return { next: w ?? missing, workout: w };
  if (enough && goalTests.length) return { next: test([...new Set(goalTests)], [{ kind: 'retest', workouts: log.length }]), workout: w };
  if (mine && !mine.tested) return { next: test(mine.tests.map((t) => t.def.id), [{ kind: 'baseline' }]), workout: w };
  if (mine?.at && now - mine.at > weeks * 7 * DAY) return { next: test(mine.tests.map((t) => t.def.id), [{ kind: 'reassess', weeks }]), workout: w };
  return { next: w ?? missing, workout: w };
}

/** What the signs of the running challenge add up to. */
function proposalsFor(j: GuidedJourney, r: Replay, c: ChallengeState | undefined, areas: AreaStanding[], rules: AdaptiveRules, now: number): Proposal[] {
  const list = j.adjustments ?? [];
  const mine = [...r.byChallenge.values()].flat().map((x) => x.s.endedAt);
  const pace = proposePace(mine, Math.min(now, ...mine), j.run.def.perWeek, list, now);
  if (!c || (c.tracks.length && !c.track)) return pace ? [pace] : [];
  const { id } = c.def;
  const done = r.byChallenge.get(id) ?? [];
  const stops = r.stopped.filter((x) => x.challengeId === id);
  const pool = c.steps.filter((s) => c.pool.includes(s.def.id) && s.workoutId && !s.away && !s.use && s.status !== 'done' && s.status !== 'locked');
  const level = c.level && proposeLevel(id, c.level, pool.flatMap((s) => s.def.level ?? []), [...done, ...stops].map((x) => x.s).sort((a, b) => a.endedAt - b.endedAt), adaptiveLevel(c.def, c.focus, areas, j).since, list, rules);
  const skips = j.run.context?.skips;
  const swap = proposeSwap(id, pool.map((s) => ({
    def: s.def, lastDone: Math.max(0, ...done.filter((x) => x.stepId === s.def.id).map((x) => x.s.endedAt)),
    skips: skips?.get(s.workoutId!) ?? [], stops: stops.filter((x) => x.stepId === s.def.id).map((x) => x.s.endedAt),
    options: [
      ...(s.def.alternatives ?? []).filter((x) => j.run.circuits.has(x)),
      // Workouts in a fixed order each have their place, so only their own substitutes can stand in.
      ...(c.def.mode === 'sequential' ? [] : pool.filter((x) => x !== s && !(skips?.get(x.workoutId!)?.length)).sort((a, b) => far(a, s) - far(b, s)).map((x) => x.def.workout)),
    ],
  })), list, rules);
  return [level, swap, pace].filter((x): x is Proposal => !!x);
}
const far = (a: StepState, b: StepState) => Math.abs(rank(a.def.level ?? 'beginner') - rank(b.def.level ?? 'beginner'));

/** Everything the screens show about one person's guided journey. */
export function evaluate(j: GuidedJourney, sessions: WorkoutSession[], now = Date.now()): EngineState {
  const { def, circuits } = j.run;
  const way = route(j);
  const r = replay(j, sessions);
  const areas = areaStandings(def, r.tests);
  const rules = { ...DEFAULT_ADAPTIVE, ...def.adaptive };
  const status = (c: ChallengeDef) => (r.challenges.has(c.id) ? 'done' : isOpen(c, way, j, r) ? 'open' : 'locked');
  const currentDef = way.find((c) => status(c) === 'open');

  const challenges = way.map((c): ChallengeState => {
    const st = status(c);
    const goals = goalsOf(c).map((g) => check(g, c, r, def));
    const front = frontier(c, r);
    const swaps = swapsOf(j.adjustments ?? [], c.id);
    const lacking = j.run.context?.lacking;
    /** The substitute to start, when one was agreed or your equipment asks for it. */
    const useOf = (s: WorkoutStep, own: string | undefined) => {
      const agreed = s.alternatives?.includes(swaps.get(s.id) ?? '') ? circuits.get(swaps.get(s.id)!) : undefined;
      return agreed ?? (own && lacking?.has(own) ? s.alternatives?.map((x) => circuits.get(x)).find((x) => x && !lacking.has(x)) : undefined);
    };
    const steps = c.steps.map((s, i): StepState => {
      const done = r.steps.get(s.id);
      const workoutId = circuits.get(s.workout);
      const waits = st === 'locked' || (c.mode === 'sequential' && !c.anyOrder && front >= 0 && i > front);
      return {
        def: s, workoutId, use: useOf(s, workoutId), away: swaps.has(s.id) && c.steps.some((x) => x.id !== s.id && x.workout === swaps.get(s.id)) || undefined, alternatives: (s.alternatives ?? []).flatMap((x) => circuits.get(x) ?? []), doneAt: done?.at, times: done?.times ?? 0,
        status: !workoutId ? 'missing' : done && c.mode === 'sequential' ? 'done' : waits ? 'locked' : 'open',
      };
    });
    const firstOpen = c.milestones.findIndex((m) => !r.milestones.has(m.id));
    const milestones = c.milestones.map((m, i): MilestoneStateG => ({
      def: m, at: r.milestones.get(m.id), conditions: m.conditions.map((x) => check(x, c, r, def)),
      pct: r.milestones.has(m.id) ? 1 : average(m.conditions.map((x) => check(x, c, r, def).part)),
      // Results from before the last target was reached say nothing about this one.
      stalled: st !== 'locked' && i === firstOpen ? stalled(m, i > 0 ? r.milestones.get(c.milestones[i - 1].id) ?? 0 : 0, j, r) : 0,
      status: r.milestones.has(m.id) ? 'done' : st !== 'locked' && (c.anyOrder || i === firstOpen) ? 'current' : 'locked',
    }));
    const suited = c.mode === 'adaptive' ? recommendTrack(c, areas) : undefined;
    const tracks = (c.mode === 'adaptive' ? c.tracks ?? [] : []).map((t): TrackState => ({
      def: t, chosen: j.tracks?.[c.id]?.id === t.id, recommended: suited?.id === t.id ? suited.why : undefined,
      workouts: (r.byChallenge.get(c.id) ?? []).filter((x) => t.steps.includes(x.stepId)).length,
    }));
    const track = tracks.find((t) => t.chosen);
    const guide = track ?? tracks.find((t) => t.recommended);
    const focus = guide ? trackFocus(guide.def, areas) : c.area;
    const adaptive = c.mode === 'adaptive' ? adaptiveLevel(c, focus, areas, j) : undefined;
    return {
      def: c, status: c === currentDef ? 'current' : st, doneAt: r.challenges.get(c.id), goals, gates: gates(c, way).map((g) => check(g, c, r, def)), steps, milestones,
      pct: st === 'done' ? 1 : st === 'locked' ? 0 : goals.length ? goals.reduce((a, g) => a + g.part, 0) / goals.length : 0,
      pool: c.mode === 'milestone' ? poolOf(c, milestones[firstOpen]) : c.steps.filter((s) => !guide || guide.def.steps.includes(s.id)).map((s) => s.id),
      tracks, track, focus,
      workouts: r.byChallenge.get(c.id)?.length ?? 0, level: adaptive?.level, levelWhy: adaptive?.why ?? [],
    };
  });

  const complete = way.length > 0 && challenges.every((c) => c.status === 'done');
  const current = challenges.find((c) => c.status === 'current');
  const suggestions = def.path === 'adaptive' && !complete ? suggestPaths(def, areas, [...r.challenges.keys()], rules, j.path, r.tests) : [];
  const paths = def.path === 'adaptive' && !complete ? suggestPaths(def, areas, [...r.challenges.keys()], rules, j.path && { ...j.path, at: -Infinity }, r.tests, true) : [];
  const running = j.status === 'active';
  const pace = paceOf(j.adjustments, def.perWeek);
  const proposals = running && !complete ? proposalsFor(j, r, current, areas, rules, now) : [];

  let next: Next | undefined;
  let workout: EngineState['workout'];
  if (running) {
    if (complete) next = { kind: 'finish' };
    else if (current) ({ next, workout } = challengeNext(current, j, r, areas, now));
    else if (!way.length) {
      const open = areas.filter((a) => !a.tested);
      next = open.length ? { kind: 'test', testIds: open.flatMap((a) => a.tests.map((t) => t.def.id)), why: [{ kind: 'untested', done: areas.length - open.length, of: areas.length }] } : { kind: 'path' };
    }
    if (current && next?.kind === 'workout') {
      const s = current.steps.find((x) => x.def.id === (next as { stepId: string }).stepId);
      if (s && s.status !== 'done') s.status = 'next';
    }
  }

  // Workouts it takes: the mandatory ones, or as many as a challenge asks for.
  const size = (c: ChallengeState) => {
    const g = c.goals.find((x) => x.cond.type === 'steps' || x.cond.type === 'workouts');
    return g ? { done: Math.min(g.have, g.need), total: g.need } : { done: c.workouts, total: c.workouts };
  };
  const sizes = challenges.map(size);
  return {
    challenges, offPath: def.challenges.filter((c) => !way.includes(c)), current, next, workout, complete, areas, suggestions, paths, proposals, pace,
    pct: challenges.length ? challenges.reduce((a, c) => a + c.pct, 0) / challenges.length : 0,
    completedAt: complete ? Math.max(...challenges.map((c) => c.doneAt ?? 0)) : undefined,
    workouts: { done: sizes.reduce((a, x) => a + x.done, 0), total: sizes.reduce((a, x) => a + x.total, 0) },
  };
}

// ---------- what an action changed ----------

export type EngineEvent =
  | { kind: 'milestone'; id: string; name: string }
  | { kind: 'challenge'; id: string; name: string }
  | { kind: 'unlocked'; id: string; name: string }
  | { kind: 'journey' };

/** What is new in `after`: each milestone, finished challenge and unlock is reported exactly once. */
export function changes(before: EngineState, after: EngineState): EngineEvent[] {
  const was = new Map(before.challenges.map((c) => [c.def.id, c]));
  const out: EngineEvent[] = [];
  for (const c of after.challenges) {
    const b = was.get(c.def.id);
    for (const m of c.milestones) if (m.status === 'done' && b?.milestones.find((x) => x.def.id === m.def.id)?.status !== 'done') out.push({ kind: 'milestone', id: m.def.id, name: m.def.name });
    if (c.status === 'done' && b?.status !== 'done') out.push({ kind: 'challenge', id: c.def.id, name: c.def.name });
    else if (b?.status === 'locked' && c.status !== 'locked') out.push({ kind: 'unlocked', id: c.def.id, name: c.def.name });
  }
  if (after.complete && !before.complete) out.push({ kind: 'journey' });
  return out;
}

/** What one new result means, compared with the target and with your earlier results. */
export interface Outcome {
  test: TestDef;
  value: number;
  /** Better than every result before it. */
  record: boolean;
  /** Difference to the last and to the first result; positive = better. Missing without earlier ones. */
  sinceLast?: number;
  sinceStart?: number;
  reached: MilestoneDef[];
  finished: boolean;
  /** The target it was aimed at, when that is still open, and what is missing. */
  target?: { need: number; gap: number; part: number };
  next?: MilestoneDef;
  /** What to do from here. */
  workout?: EngineState['workout'];
  stalled: boolean;
}

export function outcomeOf(j: GuidedJourney, sessions: WorkoutSession[], result: Assessment, now = Date.now()): Outcome | undefined {
  const test = j.run.def.tests.find((t) => t.id === result.testId);
  if (!test) return undefined;
  const earlier = j.run.tests.filter((a) => a.id !== result.id);
  const was = testStanding(test, earlier);
  const before = evaluate({ ...j, run: { ...j.run, tests: earlier } }, sessions, now);
  const after = evaluate({ ...j, run: { ...j.run, tests: [...earlier, result] } }, sessions, now);
  const gain = (from: Assessment | undefined) => (from ? Math.round((test.lowerIsBetter ? from.value - result.value : result.value - from.value) * 100) / 100 : undefined);
  const events = changes(before, after);
  const open = after.current?.milestones.find((m) => m.status === 'current');
  const cond = open?.conditions.find((x) => !x.met && x.cond.type === 'test' && x.cond.testId === test.id);
  const { value } = result;
  return {
    test, value,
    record: !!was.best && (test.lowerIsBetter ? value < was.best.value : value > was.best.value),
    sinceLast: gain(was.latest), sinceStart: gain(was.baseline),
    reached: events.flatMap((e) => (e.kind === 'milestone' ? after.challenges.flatMap((c) => c.milestones).find((m) => m.def.id === e.id)?.def ?? [] : [])),
    finished: events.some((e) => e.kind === 'journey'),
    target: cond && { need: cond.need, gap: Math.round(Math.max(0, test.lowerIsBetter ? value - cond.need : cond.need - value) * 100) / 100, part: cond.part },
    next: open?.def, workout: after.workout, stalled: isStalled(open),
  };
}

/** Challenges to remember as unlocked for this person. */
export const openedIds = (s: EngineState) => s.challenges.filter((c) => c.status !== 'locked').map((c) => c.def.id);

/** Workouts still to do, in order, for planning them on the calendar. Repeatable ones are filled up to the count. */
export function remainingWorkouts(s: EngineState, perWeek: number, weeks: number): string[] {
  const out: string[] = [];
  const room = Math.max(1, perWeek * weeks);
  for (const c of s.challenges) {
    if (c.status === 'done') continue;
    if (c.def.mode === 'sequential') { out.push(...c.steps.filter((x) => !x.def.optional && x.status !== 'done' && x.workoutId).map((x) => x.use ?? x.workoutId!)); continue; }
    const fit = c.steps.filter((x) => x.workoutId && !x.away && c.pool.includes(x.def.id) && (!x.def.level || !c.level || x.def.level === c.level));
    const pool = fit.length ? fit : c.steps.filter((x) => x.workoutId);
    const goal = c.goals.find((g) => g.cond.type === 'workouts');
    // How long a target takes is not known: an open-ended challenge fills the weeks you chose.
    const n = goal ? goal.need - goal.have : room - out.length;
    for (let i = 0; i < n && pool.length; i++) out.push(pool[i % pool.length].use ?? pool[i % pool.length].workoutId!);
    if (!goal) break;
  }
  return out.slice(0, room);
}
