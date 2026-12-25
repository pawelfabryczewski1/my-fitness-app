import { activeMs, isFinished, isHeld, isPaused, phaseLengthMs, planParts, type PlayerState } from '../clock/playerClock';
import { shownPhase } from '../clock/shownPhase';
import { exerciseNumber, sessionSets } from '../history/outcome';
import { isCompleted } from '../history/stats';
import { speedAndPace } from '../running/pace';
import type { Circuit, Phase, Settings, Timeline, WorkoutSession } from '../types';
import { TV_DEFAULTS, type TvExercise, type TvScene } from './protocol';

/** What the TV may know about an exercise: public library content, without uploads, notes or results. */
export type TvLibrary = Map<string, Pick<TvExercise, 'name' | 'muscles' | 'steps' | 'media'> & { /** Walking and running at a fixed speed. */ speedKmh?: number }>;

export interface TvWords { reps: (n: number) => string; seconds: (n: number) => string; set: (n: number, of: number) => string }

const same = (a: Phase, b: Phase) => a.blockIndex === b.blockIndex && a.round === b.round && a.exerciseIndex === b.exerciseIndex;

/** Exercises of the plan that still have work from `from` on, and those that are behind you. */
export function exercisesLeft(t: Timeline, s: PlayerState): { left: number; done: number; of: number } {
  const key = (p: Phase) => `${p.blockIndex}:${p.exerciseIndex}`;
  const work = t.phases.filter((p) => p.kind === 'work');
  const all = new Set(work.map(key));
  const open = new Set(isFinished(s) ? [] : work.filter((p) => p.index >= s.phaseIndex).map(key));
  const did = new Set(work.filter((p) => s.results[p.index]?.status === 'completed').map(key));
  return { left: open.size, done: [...all].filter((k) => !open.has(k) && did.has(k)).length, of: all.size };
}

export function setsDone(t: Timeline, s: PlayerState): { done: number; of: number } {
  const work = t.phases.filter((p) => p.kind === 'work');
  return { done: work.filter((p) => s.results[p.index]?.status === 'completed').length, of: work.length };
}

const screen = (s: Pick<Settings, 'tvDisplay' | 'sound' | 'countdownBeeps'>) => {
  const display = { ...TV_DEFAULTS, ...s.tvDisplay };
  return { display, sound: s.sound && display.audio !== 'phone', beeps: s.sound && display.audio !== 'phone' ? s.countdownBeeps : 0 };
};
type TvSettings = Parameters<typeof screen>[0];

export const idleScene = (settings: TvSettings): TvScene => ({ mode: 'idle', ...screen(settings) });

export function readyScene(circuit: Circuit, timeline: Timeline, minutes: number, lib: TvLibrary, words: TvWords, settings: TvSettings): TvScene {
  const first = timeline.phases.find((p) => p.kind === 'work');
  return { mode: 'ready', title: circuit.name, minutes, exercise: { n: 1, of: circuit.blocks.reduce((n, b) => n + b.exercises.length, 0) }, ex: first && exerciseOf(first, lib, words), ...screen(settings) };
}

function targetOf(p: Phase, words: TvWords, speedKmh?: number): string | undefined {
  if (p.style === 'amrap') return undefined;
  const dose = p.targetReps ? words.reps(p.targetReps) : p.durationMs !== null ? words.seconds(Math.round(p.durationMs / 1000)) : '';
  return [dose, speedKmh ? speedAndPace(speedKmh) : '', p.weightKg ? `${p.weightKg}\u00a0kg` : ''].filter(Boolean).join(' · ') || undefined;
}

function exerciseOf(p: Phase, lib: TvLibrary, words: TvWords): TvExercise | undefined {
  const info = p.exerciseId ? lib.get(p.exerciseId) : undefined;
  if (!info || !p.exerciseId) return undefined;
  return {
    id: p.exerciseId, name: info.name, muscles: info.muscles, steps: info.steps, media: info.media,
    target: targetOf(p, words, info.speedKmh), side: p.side && p.side !== 'both' ? p.side : undefined,
    set: p.roundsInBlock > 1 ? { n: p.round, of: p.roundsInBlock, ...(p.style === 'emom' ? { minute: true } : {}) } : undefined,
  };
}

/** Everything the TV needs for this moment. Depends only on the workout, not on the time it is made. */
export function workoutScene(circuit: Circuit, timeline: Timeline, state: PlayerState, lib: TvLibrary, words: TvWords, settings: TvSettings): TvScene {
  const sets = setsDone(timeline, state);
  const ex = exercisesLeft(timeline, state);
  const base = { title: circuit.name, done: { exercises: ex.done, of: ex.of, sets: sets.done, setsOf: sets.of }, ...screen(settings) };
  if (isFinished(state)) {
    const log = sessionSets(timeline, state);
    return { mode: 'finished', ...base, activeMs: activeMs(state, state.finishedAt!), complete: isCompleted({ sets: log, endedEarly: sets.done < sets.of } as WorkoutSession) };
  }
  const p = timeline.phases[state.phaseIndex];
  const shown = shownPhase(timeline, state.phaseIndex);
  const len = phaseLengthMs(p, state);
  const upcoming: NonNullable<TvScene['upcoming']> = [];
  let last = shown;
  for (let i = shown.index + 1; i < timeline.phases.length && upcoming.length < 3; i++) {
    const q = timeline.phases[i];
    if (q.kind !== 'work' || same(q, last)) continue;
    last = q;
    const info = q.exerciseId ? lib.get(q.exerciseId) : undefined;
    if (info) upcoming.push({ name: info.name, detail: [q.roundsInBlock > 1 && q.style !== 'emom' ? words.set(q.round, q.roundsInBlock) : '', targetOf(q, words, info.speedKmh)].filter(Boolean).join(' · '), picture: info.media.picture });
  }
  const amrap = shown.style === 'amrap';
  return {
    mode: 'run', ...base, kind: p.kind, first: state.phaseIndex === 0, paused: isPaused(state), held: isHeld(timeline, state) || undefined,
    timer: { startedAt: state.phaseStartedAt, endsAt: len === null ? undefined : state.phaseStartedAt + len, stoppedAt: state.pausedAt },
    reps: p.kind === 'work' && p.durationMs === null ? (state.repsNow ?? p.targetReps) : undefined,
    ex: amrap ? undefined : exerciseOf(shown, lib, words),
    upcoming,
    amrap: amrap ? {
      rounds: state.results[shown.index]?.amrapRounds ?? 0,
      list: (circuit.blocks[shown.blockIndex]?.exercises ?? []).map((x) => `${lib.get(x.exerciseId)?.name ?? ''} × ${x.reps ?? `${x.durationSec} s`}`),
    } : undefined,
    exercise: shown.exerciseIndex !== undefined && !amrap ? { n: exerciseNumber(circuit, shown), of: ex.of } : undefined,
    plan: planParts(timeline, state),
  };
}
