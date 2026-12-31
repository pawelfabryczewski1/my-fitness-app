import { SEC_PER_REP } from '../summary/summary';
import type { Block, Circuit, Phase, Side, Timeline } from '../types';

/** Pause between left and right side of a unilateral exercise. */
export const SIDE_SWITCH_SEC = 5;

type Draft = Omit<Phase, 'index' | 'nextWorkPhaseIndex'>;

const isPlayable = (b: Block) => b.exercises.length > 0;

/**
 * Flattens a circuit into the exact list of phases the player walks through.
 * Pure and deterministic: the same circuit always gives the same timeline.
 *
 * Rules
 * - Get ready first (if > 0 s), rest between blocks between playable blocks.
 * - circuit / tabata / superset / straight sets: rounds × exercises, unilateral
 *   exercises split into left + right with a short side switch, rest between
 *   exercises inside a round, round rest between rounds (it replaces the rest
 *   after the last exercise). Zero-second rests are left out.
 * - EMOM: one timed minute per exercise in rotation, for `minutes` minutes.
 * - `transitionSec`: a short get-ready countdown where one exercise would run
 *   straight into a different one (no rest planned). EMOM and AMRAP keep their clock.
 * - `finishSec`: a last timed rest with no exercise after it (`isClosing`).
 * - AMRAP: one work phase as long as the cap, covering the whole exercise list.
 */
export function buildTimeline(circuit: Circuit, { transitionSec = 0 }: { transitionSec?: number } = {}): Timeline {
  const out: Draft[] = [];
  const blocks = circuit.blocks.filter(isPlayable);

  if (blocks.length && circuit.getReadySec > 0) {
    out.push({ kind: 'getReady', blockIndex: 0, round: 1, roundsInBlock: 1, exercisesInBlock: 0, durationMs: circuit.getReadySec * 1000 });
  }

  blocks.forEach((b, bi) => {
    const blockIndex = circuit.blocks.indexOf(b);
    const n = b.exercises.length;
    const f = b.format ?? { type: 'circuit' as const };

    if (bi > 0 && circuit.restBetweenBlocksSec > 0) {
      out.push({ kind: 'blockRest', blockIndex, round: 1, roundsInBlock: b.rounds, exercisesInBlock: n, durationMs: circuit.restBetweenBlocksSec * 1000 });
    }

    if (f.type === 'amrap') {
      out.push({ kind: 'work', style: 'amrap', blockIndex, round: 1, roundsInBlock: 1, exerciseIndex: 0, exercisesInBlock: n,
        circuitExerciseId: b.exercises[0].id, exerciseId: b.exercises[0].exerciseId, durationMs: f.capSec * 1000 });
      return;
    }

    if (f.type === 'emom') {
      for (let m = 0; m < f.minutes; m++) {
        const x = b.exercises[m % n];
        out.push({ kind: 'work', style: 'emom', blockIndex, round: m + 1, roundsInBlock: f.minutes, exerciseIndex: m % n, exercisesInBlock: n,
          circuitExerciseId: x.id, exerciseId: x.exerciseId, durationMs: f.minuteSec * 1000, targetReps: x.reps, weightKg: x.weightKg });
      }
      return;
    }

    for (let r = 1; r <= b.rounds; r++) {
      b.exercises.forEach((x, ei) => {
        const sides: Side[] = x.splitSides ? ['left', 'right'] : ['both'];
        sides.forEach((side, si) => {
          if (si > 0) {
            out.push({ kind: 'sideSwitch', blockIndex, round: r, roundsInBlock: b.rounds, exerciseIndex: ei, exercisesInBlock: n,
              circuitExerciseId: x.id, exerciseId: x.exerciseId, side, durationMs: (x.switchSec ?? SIDE_SWITCH_SEC) * 1000 });
          }
          const timed = x.mode === 'time';
          out.push({ kind: 'work', style: timed ? 'timed' : 'reps', blockIndex, round: r, roundsInBlock: b.rounds, exerciseIndex: ei, exercisesInBlock: n,
            circuitExerciseId: x.id, exerciseId: x.exerciseId, side, durationMs: timed ? (x.durationSec ?? 0) * 1000 : null,
            targetReps: timed ? undefined : x.reps, weightKg: x.weightKg });
        });
        const lastInRound = ei === n - 1;
        if (!lastInRound && b.restBetweenExercisesSec > 0) {
          out.push({ kind: 'rest', blockIndex, round: r, roundsInBlock: b.rounds, exerciseIndex: ei, exercisesInBlock: n, durationMs: b.restBetweenExercisesSec * 1000 });
        }
      });
      if (r < b.rounds && b.restBetweenRoundsSec > 0) {
        out.push({ kind: 'roundRest', blockIndex, round: r, roundsInBlock: b.rounds, exercisesInBlock: n, durationMs: b.restBetweenRoundsSec * 1000 });
      }
    }
  });

  if (transitionSec > 0) {
    for (let i = out.length - 1; i > 0; i--) {
      const [a, b] = [out[i - 1], out[i]];
      if (a.kind !== 'work' || b.kind !== 'work' || a.exerciseId === b.exerciseId || (a.style === 'emom' && b.style === 'emom')) continue;
      out.splice(i, 0, { kind: 'getReady', blockIndex: b.blockIndex, round: b.round, roundsInBlock: b.roundsInBlock, exercisesInBlock: b.exercisesInBlock, durationMs: transitionSec * 1000 });
    }
  }

  if (blocks.length && circuit.finishSec) {
    const last = blocks[blocks.length - 1];
    out.push({ kind: 'rest', blockIndex: circuit.blocks.indexOf(last), round: 1, roundsInBlock: 1, exercisesInBlock: last.exercises.length, durationMs: circuit.finishSec * 1000 });
  }

  // Index phases and point each one at the next work phase for "Next up".
  const phases: Phase[] = out.map((p, index) => ({ ...p, index }));
  let next: number | undefined;
  for (let i = phases.length - 1; i >= 0; i--) {
    phases[i].nextWorkPhaseIndex = next;
    if (phases[i].kind === 'work') next = i;
  }
  const totalTimedMs = phases.reduce((s, p) => s + (p.durationMs ?? 0), 0);
  return { phases, totalTimedMs };
}

/** Planned length in seconds; reps are estimated. */
export const timelineSec = (t: Timeline) => t.phases.reduce((s, p) => s + (p.durationMs !== null ? p.durationMs / 1000 : (p.targetReps ?? 0) * SEC_PER_REP), 0);
