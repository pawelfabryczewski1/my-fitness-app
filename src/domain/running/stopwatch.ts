// The Free Run stopwatch. It only keeps moments in time, so it is right again after the phone was locked or the app closed.
export interface Stopwatch {
  startedAt: number;
  /** Time run before the last pause. */
  bankedMs: number;
  /** Running since; missing while paused. */
  since?: number;
  /** You tapped Finish; missing while the run goes on. */
  finishedAt?: number;
  /** Typed on the finish screen, not saved yet. */
  km?: string;
  editedMs?: number;
}

export const elapsed = (w: Stopwatch, now: number) => w.bankedMs + (w.since === undefined ? 0 : Math.max(0, now - w.since));
export const begin = (now: number): Stopwatch => ({ startedAt: now, bankedMs: 0, since: now });
export const pause = (w: Stopwatch, now: number): Stopwatch => ({ ...w, bankedMs: elapsed(w, now), since: undefined });
export const resume = (w: Stopwatch, now: number): Stopwatch => ({ ...w, since: now, finishedAt: undefined, km: undefined, editedMs: undefined });
/** Whole seconds from here on, so what is saved is what you saw. */
export const finish = (w: Stopwatch, now: number): Stopwatch => ({ ...pause(w, now), bankedMs: Math.round(elapsed(w, now) / 1000) * 1000, finishedAt: now });

export const KEY = 'free-run';
export function readRun(): Stopwatch | undefined {
  try {
    const w = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stopwatch | null;
    return w && Number.isFinite(w.startedAt) && Number.isFinite(w.bankedMs) ? w : undefined;
  } catch { return undefined; }
}
/** False when the phone could not keep it (storage full or blocked); the run goes on while the app stays open. */
export function writeRun(w: Stopwatch | undefined): boolean {
  try {
    if (w) localStorage.setItem(KEY, JSON.stringify(w)); else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
