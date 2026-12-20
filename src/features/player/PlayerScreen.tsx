import { useLastPerformanceMap } from '../../data/lastPerformance';
import { formatLast } from '../../domain/history/stats';
import { useSettings } from '../../data/hooks';
import { SEC_PER_REP } from '../../domain/summary/summary';
import { useState } from 'react';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { MediaKindSwitch } from '../media/MediaKindSwitch';
import { elapsedMs, isPaused, phaseLengthMs, progress, remainingMs, type PlayerState } from '../../domain/clock/playerClock';
import type { VisualKind } from '../../domain/media/exerciseMedia';
import type { Circuit, Exercise, Phase, Timeline } from '../../domain/types';
import { Stepper } from '../../ui/Stepper';
import { RingClock, formatClock } from './RingClock';
import { t } from '../../i18n/en';
import { InfoButton } from '../explainer/InfoButton';
import { useExplainer } from '../../data/explainers';

export interface PlayerActions {
  togglePause: () => void;
  skip: () => void;
  previous: () => void;
  adjust: (ms: number) => void;
  done: () => void;
  end: () => void;
  logLast: (patch: { reps?: number; weightKg?: number }) => void;
  amrapRound: (delta: number) => void;
  /** Opens an exercise's explainer (pauses during work if the setting says so). */
  openInfo: (exerciseId: string) => void;
}

const COLORS: Record<Phase['kind'], string> = {
  getReady: 'var(--color-ready)',
  work: 'var(--color-accent)',
  sideSwitch: 'var(--color-ready)',
  rest: 'var(--color-rest)',
  roundRest: 'var(--color-rest)',
  blockRest: 'var(--color-rest)',
};

const LABELS: Record<Phase['kind'], string> = {
  getReady: t.player.getReady,
  work: t.player.work,
  sideSwitch: t.player.sideSwitch,
  rest: t.player.rest,
  roundRest: t.player.roundRest,
  blockRest: t.player.blockRest,
};

function Ctl({ label, onClick, children, wide }: { label: string; onClick: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <button onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={label}
      className={`flex min-h-[72px] items-center justify-center rounded-2xl bg-surface-2 text-xl font-bold active:bg-line ${wide ? 'flex-[1.4]' : 'flex-1'}`}>
      {children}
    </button>
  );
}

interface Props {
  circuit: Circuit;
  timeline: Timeline;
  state: PlayerState;
  now: number;
  exMap: Map<string, Exercise>;
  actions: PlayerActions;
}

export function PlayerScreen({ circuit, timeline, state, now, exMap, actions }: Props) {
  const settings = useSettings();
  const lastPerf = useLastPerformanceMap();
  const picture = settings?.workoutPicture ?? 'animated';
  const [shownKind, setShownKind] = useState<VisualKind>('animation');
  const p = timeline.phases[state.phaseIndex];
  const paused = isPaused(state);
  const color = COLORS[p.kind];
  const isRest = p.kind === 'rest' || p.kind === 'roundRest' || p.kind === 'blockRest' || p.kind === 'getReady';
  const preview = isRest || p.kind === 'sideSwitch';
  /** Rest between exercises: "How to do the next exercise" replaces the "i". */
  const restLink = isRest && p.kind !== 'getReady';
  const shown = preview && p.nextWorkPhaseIndex !== undefined ? timeline.phases[p.nextWorkPhaseIndex] : p;
  const ex = shown?.exerciseId ? exMap.get(shown.exerciseId) : undefined;
  /** Cue line follows the explainer (shipped or admin-edited text), falling back to the exercise record. */
  const cues = useExplainer(ex)?.cues ?? ex?.formCues ?? [];
  const block = circuit.blocks[shown?.blockIndex ?? p.blockIndex];
  const cx = block?.exercises.find((x) => x.id === shown?.circuitExerciseId);
  const rem = remainingMs(timeline, state, now);
  const len = phaseLengthMs(p, state);
  const reps = p.kind === 'work' && p.durationMs === null;

  // Last reps work phase before this rest: offer quick kg/reps logging.
  let lastWork: Phase | undefined;
  for (let i = state.phaseIndex - 1; i >= 0 && isRest; i--) {
    if (timeline.phases[i].kind === 'work') { lastWork = timeline.phases[i]; break; }
  }
  const lastResult = lastWork ? state.results[lastWork.index] : undefined;
  const showLog = !!lastWork && !!lastResult && lastResult.status === 'completed' && lastWork.style === 'reps';

  const progressText = [
    block?.name,
    p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : shown && shown.roundsInBlock > 1 ? t.player.round(shown.round, shown.roundsInBlock) : null,
    shown?.exerciseIndex !== undefined && p.style !== 'amrap' ? t.player.exercise(shown.exerciseIndex + 1, shown.exercisesInBlock) : null,
  ].filter(Boolean).join(' • ');

  const doseText = shown?.style === 'amrap' ? '' : shown?.durationMs != null && shown.style !== 'emom' ? `${Math.round(shown.durationMs / 1000)} s` : shown?.targetReps ? t.player.reps(shown.targetReps) : '';
  const kgText = shown?.weightKg ? ` @ ${shown.weightKg} kg` : '';
  const lastText = shown?.style === 'reps' && shown.exerciseId ? formatLast(lastPerf.get(shown.exerciseId)) : undefined;
  /** The next different exercise after the one on screen, so its video or picture is ready in time. */
  let upcomingId: string | undefined;
  for (let i = (shown?.index ?? p.index) + 1; i < timeline.phases.length; i++) {
    const id = timeline.phases[i].exerciseId;
    if (timeline.phases[i].kind === 'work' && id && id !== ex?.id) { upcomingId = id; break; }
  }

  return (
    <div className="pt-safe pb-safe flex h-full flex-col select-none" style={{ background: isRest && p.kind !== 'getReady' ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : undefined }}>
      {/* progress */}
      <div className="px-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[15px] font-semibold text-muted">{progressText}</span>
          <button onClick={actions.end} className="min-h-12 shrink-0 rounded-xl px-3 font-semibold text-danger">{t.player.end}</button>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full" style={{ width: `${progress(timeline, state, now) * 100}%`, background: color }} />
        </div>
      </div>

      {/* phase label */}
      <div className="mt-2 text-center text-2xl font-black tracking-widest" style={{ color }}>
        {paused ? t.player.paused : LABELS[p.kind]}
        {!paused && shown?.side && shown.side !== 'both' && p.kind !== 'getReady' ? ` · ${shown.side === 'left' ? t.player.left : t.player.right}` : ''}
      </div>

      {/* animation + name */}
      {/* Tap anywhere here to pause (the ❚❚ control below is the accessible way). */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center px-4" onClick={actions.togglePause}>
        {/* "i" sits in the top-right corner so the name stays centred. In rest, the text button below does the job. */}
        {ex && !restLink && shown?.style !== 'amrap' && (
          <InfoButton exerciseId={ex.id} name={ex.name} size="lg" onOpen={() => actions.openInfo(ex.id)} className="absolute top-0 right-2 z-10" />
        )}
        {isRest && ex && <div className="mt-1 text-sm font-semibold uppercase tracking-wide text-muted">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp}</div>}
        {picture === 'none' ? <div className="flex-1" /> : <div className={`relative min-h-0 w-full flex-1 ${isRest ? 'opacity-80' : ''}`}>
          {/* Keyed by exercise: moving on unmounts (stops) the old video and starts the new one from the top.
              Changing the kind only swaps the picture; the timer and results live in the player state. */}
          {ex && <ExerciseVisual key={ex.id} exercise={ex} paused={paused} still={picture === 'still'} videoControls onShown={setShownKind}
            speed={settings?.animationSpeed ?? 1} periodSec={settings?.syncAnimationToTempo && shown?.style === 'reps' ? SEC_PER_REP : undefined}
            className="mx-auto h-full max-h-full w-full" />}
          {ex && <MediaKindSwitch exerciseId={ex.id} shown={shownKind} className="absolute top-0 left-2 z-10" />}
        </div>}
        <PrefetchExerciseVisual exerciseId={upcomingId} />
        {shown?.style === 'amrap' ? (
          <div className="w-full text-left">
            <div className="text-2xl font-black">AMRAP</div>
            <ol className="text-lg">
              {block?.exercises.map((x) => <li key={x.id}>{exMap.get(x.exerciseId)?.name} × {x.reps ?? `${x.durationSec}s`}{x.weightKg ? ` @ ${x.weightKg} kg` : ''}</li>)}
            </ol>
          </div>
        ) : (
          <>
            <div className={`w-full text-center font-black leading-tight ${picture === 'none' ? 'text-[clamp(40px,12vw,64px)]' : 'text-[clamp(28px,8vw,44px)]'}`}>{ex?.name}</div>
            <div className="text-xl font-semibold text-muted">{doseText}{kgText}</div>
            {lastText && <div className="text-[17px] font-semibold text-rest">{t.history.lastTime(lastText)}</div>}
            {!isRest && cues[0] && <div className="mt-1 text-center text-[17px] text-muted">{cues.slice(0, 2).join(' · ')}</div>}
            {!isRest && cx?.notes && <div className="text-center text-[15px] text-ready">{cx.notes}</div>}
            {restLink && ex && (
              <button onClick={(e) => { e.stopPropagation(); actions.openInfo(ex.id); }}
                className="mt-2 min-h-14 rounded-2xl bg-surface-2 px-5 text-[17px] font-semibold">
                {t.explainer.nextHowTo}
              </button>
            )}
          </>
        )}
      </div>

      {/* quick log during rest */}
      {showLog && (
        <div className="mx-4 mb-2 rounded-2xl bg-surface p-2">
          <div className="px-1 text-sm text-muted">{t.player.logTitle}: {exMap.get(lastWork!.exerciseId!)?.name}</div>
          <div className="flex justify-between gap-2">
            <Stepper compact label={t.builder.reps} value={lastResult!.reps ?? 0} min={0} max={200} format={(v) => `${v}×`} onChange={(v) => actions.logLast({ reps: v })} />
            <Stepper compact label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} min={0} max={500} format={(v) => `${v}kg`} onChange={(v) => actions.logLast({ weightKg: v })} />
          </div>
        </div>
      )}

      {/* clock */}
      <div className="flex h-[32vh] items-center justify-center gap-4 px-4" onClick={actions.togglePause}>
        {reps ? (
          <div className="flex w-full flex-col items-center gap-2">
            <div className="text-[13vh] font-black leading-none tabular-nums">{p.targetReps ?? ''}<span className="text-[5vh] text-muted"> reps</span></div>
            <div className="text-lg text-muted tabular-nums">{formatClock(elapsedMs(state, now) + 999).padStart(1, '0')}{elapsedMs(state, now) < 60000 ? ' s' : ''}</div>
            <button onClick={(e) => { e.stopPropagation(); actions.done(); }} className="min-h-24 w-full rounded-3xl bg-done text-4xl font-black text-on-done">✓ {t.player.done}</button>
          </div>
        ) : (
          <>
            <RingClock fraction={len ? (rem ?? 0) / len : 0} color={color} label={formatClock(rem ?? 0)}
              caption={p.style === 'amrap' ? `${t.player.amrapRounds}: ${state.results[p.index]?.amrapRounds ?? 0}` : undefined} />
            {p.style === 'amrap' && (
              <button onClick={(e) => { e.stopPropagation(); actions.amrapRound(1); }} className="min-h-24 rounded-3xl bg-accent px-5 text-2xl font-black text-on-accent">{t.player.amrapAdd}</button>
            )}
          </>
        )}
      </div>

      {/* controls */}
      <div className="flex gap-2 px-3 pt-3">
        <Ctl label={t.player.prev} onClick={actions.previous}>⏮</Ctl>
        <Ctl label={t.player.minus10} onClick={() => actions.adjust(-10_000)}>−10</Ctl>
        <Ctl label={paused ? t.player.play : t.player.pause} onClick={actions.togglePause} wide>{paused ? '▶' : '❚❚'}</Ctl>
        <Ctl label={t.player.plus10} onClick={() => actions.adjust(10_000)}>+10</Ctl>
        <Ctl label={t.player.skip} onClick={actions.skip}>⏭</Ctl>
      </div>
    </div>
  );
}
