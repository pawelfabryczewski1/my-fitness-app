import * as clock from '../../domain/clock/playerClock';
import type { PlayerState } from '../../domain/clock/playerClock';
import type { Circuit } from '../../domain/types';

export const SAVE_KEY = 'player-session';
/** When the running workout was last on screen; written every second, so kept apart from the workout itself. */
export const SEEN_KEY = 'player-seen';
const MAX_RESUME_AGE_MS = 24 * 60 * 60 * 1000;

/** The running workout, or the finished one until it is saved, kept on the phone so it survives the app being closed. */
export interface SavedWorkout {
  circuitId: string;
  circuitUpdatedAt: number;
  /** The plan as it was at the start, so a later edit doesn't end the workout. Missing in older saves. */
  circuit?: Circuit;
  transitionSec?: number;
  state: PlayerState;
  /** Address parameters it was started with (journey, calendar entry), so continuing still counts towards them. */
  query?: string;
}

export function readSaved(): SavedWorkout | null {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as SavedWorkout | null;
  } catch {
    return null; // broken save
  }
}

/** Storage can be full or blocked; the workout itself goes on. */
function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* not kept */ }
}
export const writeSaved = (s: SavedWorkout) => write(SAVE_KEY, JSON.stringify(s));
export const writeSeen = (now: number) => write(SEEN_KEY, String(now));
export function clearSaved() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(SEEN_KEY);
}

/** A workout that was not saved yet: a finished one for as long as it takes, an interrupted one for 24 hours. */
export function canResume(saved: SavedWorkout | null, circuit: Circuit | undefined, now: number): saved is SavedWorkout {
  return !!saved?.state && !!circuit && !circuit.deletedAt && saved.circuitId === circuit.id && (!!saved.circuit || saved.circuitUpdatedAt === circuit.updatedAt)
    && (clock.isFinished(saved.state) || now - saved.state.startedAt < MAX_RESUME_AGE_MS);
}

/** Paused at the moment it was last on screen: time while the app was closed is not training. */
export function resumeState(saved: SavedWorkout, now: number, seenAt = Number(localStorage.getItem(SEEN_KEY))): PlayerState {
  const at = seenAt ? Math.min(now, Math.max(seenAt, saved.state.phaseStartedAt)) : now;
  return clock.pause(saved.state, at);
}
