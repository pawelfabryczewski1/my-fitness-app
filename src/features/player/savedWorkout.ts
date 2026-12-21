import * as clock from '../../domain/clock/playerClock';
import type { PlayerState } from '../../domain/clock/playerClock';
import type { Circuit } from '../../domain/types';

export const SAVE_KEY = 'player-session';
const MAX_RESUME_AGE_MS = 4 * 60 * 60 * 1000;

/** The running workout, kept on the phone so it survives the app being closed. */
export interface SavedWorkout {
  circuitId: string;
  circuitUpdatedAt: number;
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

/** Only an unfinished workout from the last 4 hours whose plan hasn't changed since. */
export function canResume(saved: SavedWorkout | null, circuit: Circuit | undefined, now: number): saved is SavedWorkout {
  return !!saved?.state && !!circuit && !circuit.deletedAt && saved.circuitId === circuit.id && saved.circuitUpdatedAt === circuit.updatedAt
    && !clock.isFinished(saved.state) && now - saved.state.startedAt < MAX_RESUME_AGE_MS;
}
