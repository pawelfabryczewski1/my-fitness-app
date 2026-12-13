import type { Phase, Timeline } from '../types';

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
}

export type PlayerEvent =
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
  return { ...s, phaseIndex: index, phaseStartedAt: at, adjustMs: 0 };
}

function record(s: PlayerState, status: PhaseResult['status'], actualMs: number, extra: Partial<PhaseResult> = {}): PlayerState {
  const prev = s.results[s.phaseIndex];
  return { ...s, results: { ...s.results, [s.phaseIndex]: { ...prev, ...extra, status, actualMs } } };
}

/**
 * Advances through every timed phase that has ended by `now`. Each new phase
 * starts exactly when the previous one should have ended, so time is never lost.
 */
export function tick(t: Timeline, s: PlayerState, now: number): { state: PlayerState; events: PlayerEvent[] } {
  const events: PlayerEvent[] = [];
  let st = s;
  while (!isFinished(st) && !isPaused(st)) {
    const p = t.phases[st.phaseIndex];
    const len = phaseLengthMs(p, st);
    if (len === null || now - st.phaseStartedAt < len) break;
    const endAt = st.phaseStartedAt + len;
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
  if (p.kind === 'work') st = record(st, 'completed', elapsedMs(s, now), { reps: p.targetReps, weightKg: p.weightKg, ...logged });
  return { state: enter(t, st, s.phaseIndex + 1, now, events), events };
}

/** Skip the current phase. A skipped work phase is logged as skipped. */
export function skip(t: Timeline, s: PlayerState, now: number) {
  const p = t.phases[s.phaseIndex];
  const events: PlayerEvent[] = [];
  if (!p || isFinished(s)) return { state: s, events };
  let st = resume(s, now);
  if (p.kind === 'work' && !s.results[s.phaseIndex]) st = record(st, 'skipped', elapsedMs(s, now));
  return { state: enter(t, st, s.phaseIndex + 1, now, events), events };
}

/**
 * Previous: restarts the current phase if more than 3 s have passed,
 * otherwise jumps back to the previous work phase.
 */
export function previous(t: Timeline, s: PlayerState, now: number) {
  const events: PlayerEvent[] = [];
  if (isFinished(s)) return { state: s, events };
  const st = resume(s, now);
  if (elapsedMs(s, now) > 3000 || s.phaseIndex === 0) {
    events.push({ type: 'phaseStart', phaseIndex: s.phaseIndex });
    return { state: { ...st, phaseStartedAt: now, adjustMs: 0 }, events };
  }
  let i = s.phaseIndex - 1;
  while (i > 0 && t.phases[i].kind !== 'work') i--;
  const results = { ...st.results };
  delete results[i];
  return { state: enter(t, { ...st, results }, i, now, events), events };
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

/** Progress 0..1 across the timeline, using timed phases plus 1 s for each reps phase. */
export function progress(t: Timeline, s: PlayerState, now: number): number {
  if (isFinished(s)) return 1;
  const weight = (p: Phase) => p.durationMs ?? 1000;
  const total = t.phases.reduce((a, p) => a + weight(p), 0) || 1;
  const before = t.phases.slice(0, s.phaseIndex).reduce((a, p) => a + weight(p), 0);
  const cur = t.phases[s.phaseIndex];
  const len = phaseLengthMs(cur, s);
  const within = len === null ? 0 : Math.min(1, elapsedMs(s, now) / (len || 1)) * weight(cur);
  return Math.min(1, (before + within) / total);
}
