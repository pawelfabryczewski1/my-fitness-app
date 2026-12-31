import { activeMs, isHeld, isPaused, phaseLengthMs, progress, remainingMs, type PlayerState } from '../../domain/clock/playerClock';
import { isClosing, shownPhase } from '../../domain/clock/shownPhase';
import { exerciseNumber } from '../../domain/history/outcome';
import { timelineSec } from '../../domain/timeline/buildTimeline';
import type { Circuit, Exercise, Phase, Timeline } from '../../domain/types';
import { t } from '../../i18n/en';
import { speedLine } from '../running/parts';

const COLORS: Record<Phase['kind'], string> = {
  getReady: 'var(--color-ready)',
  work: 'var(--color-accent)',
  sideSwitch: 'var(--color-ready)',
  rest: 'var(--color-rest)',
  roundRest: 'var(--color-rest)',
  blockRest: 'var(--color-rest)',
};

const PHASE_LABELS: Record<Phase['kind'], string> = {
  getReady: t.player.getReady,
  work: t.player.work,
  sideSwitch: t.player.sideSwitch,
  rest: t.player.rest,
  roundRest: t.player.roundRest,
  blockRest: t.player.blockRest,
};

/** What the running moment of a workout shows, for the phone layout and the big-screen layout alike. */
export function phaseView(circuit: Circuit, timeline: Timeline, state: PlayerState, now: number, exMap: Map<string, Exercise>) {
  const p = timeline.phases[state.phaseIndex];
  const isRest = p.kind === 'rest' || p.kind === 'roundRest' || p.kind === 'blockRest' || p.kind === 'getReady';
  const shown = shownPhase(timeline, state.phaseIndex);
  const ex = shown?.exerciseId ? exMap.get(shown.exerciseId) : undefined;
  const block = circuit.blocks[shown?.blockIndex ?? p.blockIndex];

  // Last reps work phase before this rest: offer quick kg/reps logging.
  let lastWork: Phase | undefined;
  for (let i = state.phaseIndex - 1; i >= 0 && isRest; i--) {
    if (timeline.phases[i].kind === 'work') { lastWork = timeline.phases[i]; break; }
  }
  const lastResult = lastWork ? state.results[lastWork.index] : undefined;

  const exerciseTotal = circuit.blocks.reduce((n, b) => n + b.exercises.length, 0);
  const seconds = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

  /** The next different exercise after the one on screen, so its video or picture is ready in time. */
  let upcomingId: string | undefined;
  for (let i = (shown?.index ?? p.index) + 1; i < timeline.phases.length; i++) {
    const id = timeline.phases[i].exerciseId;
    if (timeline.phases[i].kind === 'work' && id && id !== ex?.id) { upcomingId = id; break; }
  }

  const dose = shown && shown.style !== 'amrap'
    ? [shown.targetReps ? t.player.reps(shown.targetReps) : '', shown.weightKg ? `${shown.weightKg}\u00a0kg` : ''].filter(Boolean).join(' · ') || undefined
    : undefined;
  /** Speed, pace and expected distance of a run at a fixed speed. */
  const pace = shown && shown.style !== 'amrap' ? speedLine(ex, shown.durationMs && shown.durationMs / 1000) : undefined;

  return {
    p, isRest,
    /** The countdown after the last exercise. */
    closing: isClosing(p),
    /** What is going on, in capitals. */
    label: isClosing(p) ? t.player.closing : PHASE_LABELS[p.kind],
    /** The button that ends a break. */
    skipText: isClosing(p) ? t.player.finishNow : p.kind === 'getReady' ? t.player.skipCountdown : t.player.skipRest,
    shown, ex, block, upcomingId, lastWork, lastResult,
    paused: isPaused(state),
    /** A break is over and waits for a tap. */
    held: isHeld(timeline, state),
    color: COLORS[p.kind],
    cx: block?.exercises.find((x) => x.id === shown?.circuitExerciseId),
    rem: remainingMs(timeline, state, now),
    len: phaseLengthMs(p, state),
    reps: p.kind === 'work' && p.durationMs === null,
    /** Which exercise of the plan this is; an AMRAP is all of them at once. */
    exercise: shown?.exerciseIndex !== undefined && shown.style !== 'amrap' ? { n: exerciseNumber(circuit, shown), of: exerciseTotal } : undefined,
    showLog: !!lastWork && !!lastResult && lastResult.status === 'completed' && lastWork.style === 'reps',
    done: progress(timeline, state, now),
    timeText: t.player.timeOf(seconds(activeMs(state, now)), seconds(timelineSec(timeline) * 1000)),
    progressText: [
      shown?.exerciseIndex !== undefined ? t.player.exercise(exerciseNumber(circuit, shown), exerciseTotal) : null,
      p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : shown && shown.roundsInBlock > 1 ? t.player.round(shown.round, shown.roundsInBlock) : null,
      block?.name,
    ].filter(Boolean).join(' · '),
    /** Target reps and weight of the exercise on screen, shown inside the ring. */
    dose,
    pace,
    /** Everything to aim for in one line, for the screens without a line of its own for the pace. */
    target: [dose, pace].filter(Boolean).join(' · ') || undefined,
  };
}
