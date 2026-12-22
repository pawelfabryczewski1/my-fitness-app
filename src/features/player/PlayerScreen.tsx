import { useLastPerformanceMap } from '../../data/lastPerformance';
import { formatLast } from '../../domain/history/stats';
import { useEquipment, useSettings } from '../../data/hooks';
import { SEC_PER_REP } from '../../domain/summary/summary';
import { useState } from 'react';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { MediaKindSwitch } from '../media/MediaKindSwitch';
import { activeMs, elapsedMs, isPaused, phaseLengthMs, progress, remainingMs, type PlayerState } from '../../domain/clock/playerClock';
import type { VisualKind } from '../../domain/media/exerciseMedia';
import type { Circuit, Exercise, Phase, Timeline } from '../../domain/types';
import { exerciseNumber } from '../../domain/history/outcome';
import { timelineSec } from '../../domain/timeline/buildTimeline';
import { Icon } from '../../ui/Icon';
import { Stepper } from '../../ui/Stepper';
import { RingClock, formatClock } from './RingClock';
import { t } from '../../i18n/en';
import { InfoButton } from '../explainer/InfoButton';
import { useExplainer } from '../../data/explainers';

export interface PlayerActions {
  togglePause: () => void;
  /** Moves on; counts the exercise when at least half of it was done. */
  next: () => void;
  skip: () => void;
  repeat: () => void;
  previous: () => void;
  adjust: (ms: number) => void;
  done: () => void;
  end: () => void;
  menu: () => void;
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

function Ctl({ label, onClick, icon, main, disabled }: { label: string; onClick: () => void; icon: React.ReactNode; main?: boolean; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`flex min-h-[72px] min-w-0 sideways:min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-surface-2 active:bg-line disabled:opacity-30 ${main ? 'flex-[1.4]' : 'flex-1'}`}>
      <span aria-hidden className="flex h-7 items-center text-xl font-bold">{icon}</span>
      <span className="text-[11px] font-semibold min-[360px]:text-[13px]">{label}</span>
    </button>
  );
}

const Adjust = ({ label, text, onClick }: { label: string; text: string; onClick: () => void }) => (
  <button onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={label} className="size-14 shrink-0 rounded-full bg-surface-2 text-lg font-bold active:bg-line">{text}</button>
);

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
  const guide = useExplainer(ex);
  const cues = guide?.cues ?? ex?.formCues ?? [];
  const equipment = useEquipment();
  const gear = (ex?.equipmentKeys ?? []).filter((k) => k !== 'bodyweight').map((k) => equipment?.find((e) => e.key === k)?.label ?? k).join(', ');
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

  const afterThis = p.kind === 'work' ? timeline.phases[p.index + 1] : undefined;
  const restAfter = afterThis && ['rest', 'roundRest', 'blockRest'].includes(afterThis.kind) ? afterThis.durationMs! / 1000 : 0;
  const facts = [gear, restAfter ? t.player.thenRest(restAfter) : ''].filter(Boolean).join(' · ');
  const exerciseTotal = circuit.blocks.reduce((n, b) => n + b.exercises.length, 0);
  const seconds = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

  const progressText = [
    shown?.exerciseIndex !== undefined ? t.player.exercise(exerciseNumber(circuit, shown), exerciseTotal) : null,
    p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : shown && shown.roundsInBlock > 1 ? t.player.round(shown.round, shown.roundsInBlock) : null,
    block?.name,
  ].filter(Boolean).join(' · ');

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
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{circuit.name}</h1>
          <button onClick={actions.menu} aria-label={t.player.more} className="size-12 shrink-0 text-2xl leading-none">⋯</button>
          <button onClick={actions.end} className="-mr-2 min-h-12 shrink-0 rounded-xl px-2 font-semibold text-danger">{t.player.end}</button>
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[15px] text-muted">
          <span className="min-w-0 truncate font-semibold">{progressText}</span>
          <span className="shrink-0 tabular-nums">{t.player.timeOf(seconds(activeMs(state, now)), seconds(timelineSec(timeline) * 1000))}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress(timeline, state, now) * 100)}>
          <div className="h-full rounded-full" style={{ width: `${progress(timeline, state, now) * 100}%`, background: color }} />
        </div>
      </div>

      {/* phase label */}
      <div className="mt-2 text-center text-2xl font-black tracking-widest" style={{ color }}>
        {paused ? t.player.paused : LABELS[p.kind]}
        {!paused && shown?.side && shown.side !== 'both' && p.kind !== 'getReady' ? ` · ${shown.side === 'left' ? t.player.left : t.player.right}` : ''}
      </div>

      <div className="flex min-h-0 flex-1 flex-col sideways:flex-row sideways:items-center">
      {/* animation + name */}
      {/* Tap anywhere here to pause (the ❚❚ control below is the accessible way). */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center px-4 short:justify-center" onClick={actions.togglePause}>
        {/* "i" sits in the top-right corner so the name stays centred. In rest, the text button below does the job. */}
        {ex && !restLink && shown?.style !== 'amrap' && (
          <InfoButton exerciseId={ex.id} name={ex.name} size="lg" onOpen={() => actions.openInfo(ex.id)} className="absolute top-0 right-2 z-10" />
        )}
        {isRest && ex && <div className="mt-1 text-sm font-semibold uppercase tracking-wide text-muted sideways:hidden">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp}</div>}
        {picture === 'none' ? <div className="flex-1" /> : <div className={`relative min-h-0 w-full flex-1 ${showLog ? 'hidden tall:block' : 'short:hidden'} ${isRest ? 'opacity-80' : ''}`}>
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
            <div className={`w-full text-center font-black leading-tight ${picture === 'none' ? 'text-[clamp(40px,12vw,64px)]' : 'text-[clamp(28px,8vw,44px)]'} sideways:text-[26px]`}>{ex?.name}</div>
            <div className="text-xl font-semibold text-muted">{doseText}{kgText}</div>
            {lastText && <div className="text-[17px] font-semibold text-rest">{t.history.lastTime(lastText)}</div>}
            {facts && <div className={`text-center text-[15px] text-muted ${isRest ? 'short:hidden' : ''}`}>{facts}</div>}
            {!isRest && guide?.summary && <p className="mt-1 hidden max-w-2xl text-center text-[15px] tall:line-clamp-2">{guide.summary}</p>}
            {!isRest && cues[0] && <div className="mt-1 text-center text-[17px] text-muted">{cues.slice(0, 2).join(' · ')}</div>}
            {!isRest && cx?.notes && <div className="text-center text-[15px] text-ready">{cx.notes}</div>}
          </>
        )}
        {isRest && (
          <div className="mt-2 flex w-full max-w-md gap-2">
            {restLink && ex && shown?.style !== 'amrap' && (
              <button onClick={(e) => { e.stopPropagation(); actions.openInfo(ex.id); }} className="min-h-14 flex-1 rounded-2xl bg-surface-2 px-3 text-[17px] sideways:min-h-11 font-semibold">{t.explainer.nextHowTo}</button>
            )}
            <button onClick={(e) => { e.stopPropagation(); actions.next(); }} className="min-h-14 flex-1 rounded-2xl bg-accent px-3 text-[17px] sideways:min-h-11 font-bold text-on-accent">{restLink ? t.player.skipRest : t.player.skipCountdown}</button>
          </div>
        )}
      </div>

      {/* quick log during rest */}
      {showLog && (
        <div className="mx-4 mb-2 rounded-2xl bg-surface p-2 short:mx-2 short:p-1 sideways:shrink-0">
          <div className="px-1 text-sm text-muted">{t.player.logTitle}: {exMap.get(lastWork!.exerciseId!)?.name}</div>
          <div className="flex justify-between gap-2 short:gap-0 sideways:flex-col">
            <Stepper compact label={t.builder.reps} value={lastResult!.reps ?? 0} min={0} max={200} format={(v) => `${v}×`} onChange={(v) => actions.logLast({ reps: v })} />
            <Stepper compact label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} min={0} max={500} format={(v) => `${v}kg`} onChange={(v) => actions.logLast({ weightKg: v })} />
          </div>
        </div>
      )}

      {/* clock */}
      <div className={`flex items-center justify-center gap-4 px-4 sideways:flex-1 ${reps ? '' : 'h-[28vh] short:h-[21vh] sideways:h-[42vh]'}`} onClick={actions.togglePause}>
        {reps ? (
          <div className="flex w-full max-w-3xl flex-col items-center gap-1">
            <div className="text-[11vh] font-black leading-none tabular-nums">{p.targetReps ?? ''}<span className="text-[5vh] text-muted"> reps</span></div>
            <div className="text-lg text-muted tabular-nums">{formatClock(elapsedMs(state, now) + 999).padStart(1, '0')}{elapsedMs(state, now) < 60000 ? ' s' : ''}</div>
            <button onClick={(e) => { e.stopPropagation(); actions.done(); }} className="mt-1 min-h-24 w-full rounded-3xl bg-done text-4xl short:min-h-16 font-black text-on-done">✓ {t.player.done}</button>
          </div>
        ) : (
          <>
            <Adjust label={t.player.minus10} text="−10" onClick={() => actions.adjust(-10_000)} />
            <RingClock fraction={len ? (rem ?? 0) / len : 0} color={color} label={formatClock(rem ?? 0)}
              caption={p.style === 'amrap' ? `${t.player.amrapRounds}: ${state.results[p.index]?.amrapRounds ?? 0}` : undefined} />
            <Adjust label={t.player.plus10} text="+10" onClick={() => actions.adjust(10_000)} />
            {p.style === 'amrap' && (
              <button onClick={(e) => { e.stopPropagation(); actions.amrapRound(1); }} className="min-h-24 rounded-3xl bg-accent px-5 text-2xl font-black text-on-accent">{t.player.amrapAdd}</button>
            )}
          </>
        )}
      </div>

      </div>

      {/* controls */}
      <div className="mx-auto flex w-full max-w-3xl gap-2 px-3 pt-3 short:gap-1.5 short:px-2 short:pt-2">
        <Ctl label={t.player.prev} onClick={actions.previous} icon={<Icon name="previous" />} />
        <Ctl label={t.player.repeat} onClick={actions.repeat} icon={<Icon name="repeat" />} />
        <Ctl label={paused ? t.player.play : t.player.pause} onClick={actions.togglePause} main icon={paused ? '▶' : '❚❚'} />
        <Ctl label={t.player.skip} onClick={actions.skip} disabled={isRest} icon={<Icon name="skip" />} />
        <Ctl label={t.player.next} onClick={actions.next} icon={<Icon name="next" />} />
      </div>
    </div>
  );
}
