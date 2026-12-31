import { SEC_PER_REP } from '../summary/summary';
import type { Phase, Timeline } from '../types';
import { isClosing } from './shownPhase';

/**
 * The player's clock is plain data derived from timestamps. Nothing counts
 * seconds with setInterval: the screen just asks "what time is it now?" and
 * these functions answer. Backgrounding the app or a slow phone cannot make it
 * drift, and after a long pause in the background `tick` catches up.
 *
 * `now` is any monotonic millisecond clock (Date.now() is fine and survives
 * reloads, which performance.now() does not).
 */

export interface PhaseResult {
  status: 'completed' | 'skipped';
  actualMs: number;
  reps?: number;
  weightKg?: number;
  amrapRounds?: number;
}

export interface PlayerState {
  phaseIndex: number;
  phaseStartedAt: number;
  adjustMs: number; // +10 / −10 s on the current phase
  pausedAt?: number;
  pausedTotalMs: number; // whole-workout paused time, for active duration
  startedAt: number;
  finishedAt?: number;
  results: Record<number, PhaseResult>;
  /** Repetitions changed for the set that is running now. */
  repsNow?: number;
}

export type PlayerEvent =
  /** A rest is over and the next exercise waits for a tap (automatic transitions are off). */
  | { type: 'held'; phaseIndex: number }
  | { type: 'phaseStart'; phaseIndex: number }
  | { type: 'finished' };

export function startPlayer(now: number): PlayerState {
  return { phaseIndex: 0, phaseStartedAt: now, adjustMs: 0, pausedTotalMs: 0, startedAt: now, results: {} };
}

export const isPaused = (s: PlayerState) => s.pausedAt !== undefined;
export const isFinished = (s: PlayerState) => s.finishedAt !== undefined;

export function elapsedMs(s: PlayerState, now: number): number {
  return Math.max(0, (s.pausedAt ?? s.finishedAt ?? now) - s.phaseStartedAt);
}

export function phaseLengthMs(p: Phase | undefined, s: PlayerState): number | null {
  if (!p || p.durationMs === null) return null;
  return Math.max(0, p.durationMs + s.adjustMs);
}

/** Milliseconds left in the current timed phase, or null for a reps phase. */
export function remainingMs(t: Timeline, s: PlayerState, now: number): number | null {
  const len = phaseLengthMs(t.phases[s.phaseIndex], s);
  return len === null ? null : Math.max(0, len - elapsedMs(s, now));
}

function enter(t: Timeline, s: PlayerState, index: number, at: number, events: PlayerEvent[]): PlayerState {
  if (index >= t.phases.length) {
    events.push({ type: 'finished' });
    return { ...s, phaseIndex: t.phases.length - 1, finishedAt: at, adjustMs: 0, pausedAt: undefined };
  }
  events.push({ type: 'phaseStart', phaseIndex: index });
  return { ...s, phaseIndex: index, phaseStartedAt: at, adjustMs: 0, repsNow: undefined };
}

/** A break before the next exercise. The countdowns at the start and the end always run by themselves. */
const isBreak = (p: Phase | undefined) => !!p && !isClosing(p) && (p.kind === 'rest' || p.kind === 'roundRest' || p.kind === 'blockRest' || (p.kind === 'getReady' && p.index > 0));

/** The break is over, and the next exercise starts when you say so. */
export const isHeld = (t: Timeline, s: PlayerState) => !isFinished(s) && s.pausedAt !== undefined && isBreak(t.phases[s.phaseIndex]) && remainingMs(t, s, s.pausedAt) === 0;

function record(s: PlayerState, status: PhaseResult['status'], actualMs: number, extra: Partial<PhaseResult> = {}): PlayerState {
  const prev = s.results[s.phaseIndex];
  return { ...s, results: { ...s.results, [s.phaseIndex]: { ...prev, ...extra, status, actualMs } } };
}

/**
 * Advances through every timed phase that has ended by `now`. Each new phase
 * starts exactly when the previous one should have ended, so time is never lost.
 * With `hold`, a break that is over waits for a tap instead of starting the next exercise.
 */
export function tick(t: Timeline, s: PlayerState, now: number, hold = false): { state: PlayerState; events: PlayerEvent[] } {
  const events: PlayerEvent[] = [];
  let st = s;
  while (!isFinished(st) && !isPaused(st)) {
    const p = t.phases[st.phaseIndex];
    const len = phaseLengthMs(p, st);
    if (len === null || now - st.phaseStartedAt < len) break;
    const endAt = st.phaseStartedAt + len;
    if (hold && isBreak(p)) {
      st = { ...st, pausedAt: endAt };
      events.push({ type: 'held', phaseIndex: st.phaseIndex });
      break;
    }
    if (p.kind === 'work') st = record(st, 'completed', len, { reps: p.targetReps, weightKg: p.weightKg });
    st = enter(t, st, st.phaseIndex + 1, endAt, events);
  }
  return { state: st, events };
}

export function pause(s: PlayerState, now: number): PlayerState {
  return isPaused(s) || isFinished(s) ? s : { ...s, pausedAt: now };
}

export function resume(s: PlayerState, now: number): PlayerState {
  if (s.pausedAt === undefined) return s;
  const pausedFor = now - s.pausedAt;
  return { ...s, phaseStartedAt: s.phaseStartedAt + pausedFor, pausedTotalMs: s.pausedTotalMs + pausedFor, pausedAt: undefined };
}

/** Rep-based work: the big Done button. */
export function done(t: Timeline, s: PlayerState, now: number, logged: Partial<PhaseResult> = {}) {
  const p = t.phases[s.phaseIndex];
  const events: PlayerEvent[] = [];
  if (!p || isFinished(s)) return { state: s, events };
  let st = resume(s, now);
  if (p.kind === 'work') st = record(st, 'completed', elapsedMs(s, now), { reps: s.repsNow ?? p.targetReps, weightKg: p.weightKg, ...logged });
  return { state: enter(t, st, s.phaseIndex + 1, now, events), events };
}

/** Work phases of one exercise in one round belong together: left and right side are one exercise. */
const sameExercise = (a: Phase, b: Phase) => a.blockIndex === b.blockIndex && a.round === b.round && a.exerciseIndex === b.exerciseIndex;

/** Whether at least half of the current exercise was done, so moving on early still counts it. */
function halfDone(p: Phase, s: PlayerState, now: number): boolean {
  if (p.style === 'amrap' && s.results[s.phaseIndex]?.amrapRounds) return true;
  const planned = phaseLengthMs(p, s) ?? (p.targetReps ?? 0) * SEC_PER_REP * 1000;
  return elapsedMs(s, now) >= planned / 2;
}

/** Moves on. Work counts as completed when at least half of it was done, otherwise as skipped. */
export function next(t: Timeline, s: PlayerState, now: number) {
  const p = t.phases[s.phaseIndex];
  const events: PlayerEvent[] = [];
  if (!p || isFinished(s)) return { state: s, events };
  if (p.kind === 'work' && halfDone(p, s, now)) return done(t, s, now);
  let st = resume(s, now);
  if (p.kind === 'work' && s.results[s.phaseIndex]?.status !== 'completed') st = record(st, 'skipped', elapsedMs(s, now));
  return { state: enter(t, st, s.phaseIndex + 1, now, events), events };
}

/** Skips the current exercise with whatever is left of it (both sides). A set that was already done stays done. */
export function skip(t: Timeline, s: PlayerState, now: number) {
  const p = t.phases[s.phaseIndex];
  const events: PlayerEvent[] = [];
  if (!p || isFinished(s)) return { state: s, events };
  if (p.kind !== 'work' && p.kind !== 'sideSwitch') return next(t, s, now);
  let st = resume(s, now);
  let after = s.phaseIndex;
  for (let i = s.phaseIndex; i < t.phases.length; i++) {
    const q = t.phases[i];
    if ((q.kind !== 'work' && q.kind !== 'sideSwitch') || !sameExercise(p, q)) break;
    if (q.kind === 'work' && st.results[i]?.status !== 'completed') {
      st = { ...st, results: { ...st.results, [i]: { ...st.results[i], status: 'skipped', actualMs: i === s.phaseIndex ? elapsedMs(s, now) : 0 } } };
    }
    after = i + 1;
  }
  return { state: enter(t, st, after, now, events), events };
}

/** The first phase (first side) of the exercise that work phase `i` belongs to. */
function exerciseStart(t: Timeline, i: number): number {
  let start = i;
  for (let k = i - 1; k >= 0 && t.phases[k].kind !== 'rest' && sameExercise(t.phases[k], t.phases[i]); k--) if (t.phases[k].kind === 'work') start = k;
  return start;
}
const lastWorkBefore = (t: Timeline, i: number) => {
  let k = i - 1;
  while (k >= 0 && t.phases[k].kind !== 'work') k--;
  return k;
};

/** Starts the exercise again; during a rest, the one just finished. Its earlier result stays until it is done again. */
export function repeat(t: Timeline, s: PlayerState, now: number) {
  const events: PlayerEvent[] = [];
  const p = t.phases[s.phaseIndex];
  if (!p || isFinished(s)) return { state: s, events };
  const work = p.kind === 'work' ? s.phaseIndex : lastWorkBefore(t, s.phaseIndex);
  return { state: enter(t, resume(s, now), work < 0 ? 0 : exerciseStart(t, work), now, events), events };
}

/** Goes back to the exercise before this one; during a rest, to the one just finished. At the first one it starts again. */
export function previous(t: Timeline, s: PlayerState, now: number) {
  const events: PlayerEvent[] = [];
  const p = t.phases[s.phaseIndex];
  if (!p || isFinished(s)) return { state: s, events };
  const from = p.kind === 'work' ? exerciseStart(t, s.phaseIndex) : p.kind === 'sideSwitch' ? exerciseStart(t, lastWorkBefore(t, s.phaseIndex)) : s.phaseIndex;
  const work = lastWorkBefore(t, from);
  const to = work < 0 ? (p.kind === 'work' || p.kind === 'sideSwitch' ? from : 0) : exerciseStart(t, work);
  return { state: enter(t, resume(s, now), to, now, events), events };
}

/** +10 s / −10 s on the current timed phase. Never below 1 s left. */
export function adjust(t: Timeline, s: PlayerState, now: number, deltaMs: number): PlayerState {
  const len = phaseLengthMs(t.phases[s.phaseIndex], s);
  if (len === null || isFinished(s)) return s;
  const minAdjust = elapsedMs(s, now) + 1000 - (t.phases[s.phaseIndex].durationMs ?? 0);
  return { ...s, adjustMs: Math.max(minAdjust, s.adjustMs + deltaMs) };
}

/** Ends the workout early. */
export function finish(s: PlayerState, now: number): PlayerState {
  return isFinished(s) ? s : { ...resume(s, now), finishedAt: now };
}

/** Fills in reps / kg / AMRAP rounds for a work phase after the fact (e.g. during the following rest). */
export function logResult(s: PlayerState, phaseIndex: number, patch: Partial<PhaseResult>): PlayerState {
  const prev = s.results[phaseIndex];
  if (!prev) return s;
  return { ...s, results: { ...s.results, [phaseIndex]: { ...prev, ...patch } } };
}

export function activeMs(s: PlayerState, now: number): number {
  const end = s.finishedAt ?? s.pausedAt ?? now;
  return Math.max(0, end - s.startedAt - s.pausedTotalMs);
}

/** Planned time before, in and after the current phase; repetitions are estimated. */
export function planParts(t: Timeline, s: PlayerState): { before: number; now: number; after: number } {
  const weight = (p: Phase) => p.durationMs ?? (p.targetReps || 1) * SEC_PER_REP * 1000;
  const sum = (ps: Phase[]) => ps.reduce((a, p) => a + weight(p), 0);
  return { before: sum(t.phases.slice(0, s.phaseIndex)), now: weight(t.phases[s.phaseIndex]), after: sum(t.phases.slice(s.phaseIndex + 1)) };
}

/** Progress 0..1 across the timeline by planned time; reps are estimated and fill up to Done. */
export function progress(t: Timeline, s: PlayerState, now: number): number {
  if (isFinished(s)) return 1;
  const plan = planParts(t, s);
  const len = phaseLengthMs(t.phases[s.phaseIndex], s);
  const within = Math.min(len === null ? 0.95 : 1, elapsedMs(s, now) / ((len ?? plan.now) || 1)) * plan.now;
  return Math.min(1, (plan.before + within) / (plan.before + plan.now + plan.after || 1));
}

/** Changes the repetitions of the running set; that number is saved when the set is done. */
export function setReps(t: Timeline, s: PlayerState, reps: number): PlayerState {
  const p = t.phases[s.phaseIndex];
  return isFinished(s) || p?.kind !== 'work' || p.durationMs !== null ? s : { ...s, repsNow: Math.max(0, Math.round(reps)) };
}
