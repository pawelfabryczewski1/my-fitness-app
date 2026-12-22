import { describe, expect, it } from 'vitest';
import { shownPhase } from '../src/domain/clock/shownPhase';
import type { Phase, Timeline } from '../src/domain/types';

const phase = (p: Partial<Phase>) => ({ blockIndex: 0, round: 1, roundsInBlock: 1, exercisesInBlock: 2, durationMs: 1000, ...p }) as Phase;
const timeline = { phases: [
  phase({ index: 0, kind: 'getReady', nextWorkPhaseIndex: 1 }),
  phase({ index: 1, kind: 'work', exerciseId: 'a', nextWorkPhaseIndex: 3 }),
  phase({ index: 2, kind: 'rest', nextWorkPhaseIndex: 3 }),
  phase({ index: 3, kind: 'work', exerciseId: 'b' }),
  phase({ index: 4, kind: 'rest' }),
] } as Timeline;

describe('shownPhase', () => {
  it('shows the running exercise during work and the next one before it starts', () => {
    expect([0, 1, 2, 3].map((i) => shownPhase(timeline, i).exerciseId)).toEqual(['a', 'a', 'b', 'b']);
  });
  it('falls back to the phase itself when nothing comes next', () => {
    expect(shownPhase(timeline, 4).index).toBe(4);
  });
});
