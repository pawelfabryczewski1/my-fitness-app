import type { Phase, Timeline } from '../types';

/** The countdown after the last exercise: a rest that leads to nothing. */
export const isClosing = (p: Phase | undefined) => p?.kind === 'rest' && p.nextWorkPhaseIndex === undefined;

/** The exercise phase the player shows: the running one, or the next one during rest, countdowns and side switches. */
export function shownPhase(timeline: Timeline, phaseIndex: number): Phase {
  const p = timeline.phases[phaseIndex];
  return p.kind !== 'work' && p.nextWorkPhaseIndex !== undefined ? timeline.phases[p.nextWorkPhaseIndex] : p;
}
