import { useEffect, useState, type ReactNode } from 'react';
import { useExerciseVisuals } from '../../data/exerciseMedia';
import { useSettings } from '../../data/hooks';
import { settingsRepo } from '../../data/repositories';
import { elapsedMs } from '../../domain/clock/playerClock';
import { availableKinds, type VisualKind } from '../../domain/media/exerciseMedia';
import { SEC_PER_REP } from '../../domain/summary/summary';
import { exercisesLeft } from '../../domain/tv/scene';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { useMirroring } from '../../tv/mirroring';
import { Icon } from '../../ui/Icon';
import { muscleLabel } from '../../ui/labels';
import { Stepper } from '../../ui/Stepper';
import { InfoButton } from '../explainer/InfoButton';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { KIND_ICON } from '../media/kindIcon';
import { AirPlayButton } from '../tv/AirPlayButton';
import { leaveLandscape, useLandscape } from './landscape';
import type { PlayerProps } from './PlayerScreen';
import { phaseView } from './phaseView';
import { formatClock } from './RingClock';

/* Sizes follow the screen (cqw, cqh), so small and large phones and tablets keep the same proportions. */

const Bar = ({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) => (
  <button onClick={onClick} className="flex min-w-0 flex-col items-center justify-center rounded-2xl bg-surface-2 active:bg-line">
    <span aria-hidden className="flex h-6 items-center text-lg font-bold">{icon}</span>
    <span className="max-w-full truncate px-0.5 text-[12px] font-semibold @min-[700px]:text-[14px]">{label}</span>
  </button>
);
const Main = ({ onClick, className, children }: { onClick: () => void; className: string; children: ReactNode }) => (
  <button onClick={onClick} className={`min-w-0 rounded-2xl px-2 text-[clamp(18px,2.8cqw,32px)] leading-tight font-black active:opacity-80 ${className}`}>{children}</button>
);
const Round = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button onClick={onClick} aria-label={label} className="size-12 shrink-0 rounded-full bg-surface-2 text-lg font-bold active:bg-line @min-[700px]:size-14">{children}</button>
);
const Tool = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button onClick={onClick} aria-label={label} title={label} className="flex h-12 w-11 shrink-0 items-center justify-center text-lg font-bold text-muted active:text-text">{children}</button>
);

/** The demonstration's own controls. They never touch the workout. */
export function DemoTools({ id, shown, paused, onPaused, onReplay }: { id: string; shown: VisualKind; paused: boolean; onPaused: (v: boolean) => void; onReplay: () => void }) {
  const kinds = availableKinds(useExerciseVisuals(id));
  const other = kinds[(kinds.indexOf(shown) + 1) % kinds.length];
  const moves = shown !== 'illustration';
  return (
    <div className="flex shrink-0">
      {moves && <Tool label={paused ? t.landscape.playDemo : t.landscape.pauseDemo} onClick={() => onPaused(!paused)}><span className="text-base">{paused ? '▶' : '❚❚'}</span></Tool>}
      {moves && <Tool label={t.landscape.replay} onClick={() => { onReplay(); onPaused(false); }}><Icon name="repeat" className="size-5" /></Tool>}
      {kinds.length > 1 && <Tool label={t.landscape.show(t.media.kindShort[other])} onClick={() => void settingsRepo.update({ exerciseMedia: other })}><span className="rounded-lg border-2 border-line px-1.5 text-base">{KIND_ICON[other]}</span></Tool>}
    </div>
  );
}

/** Shown for a moment when the page was turned but the phone is still upright. */
function TurnHint() {
  const turned = useLandscape((s) => s.turned);
  const [show, setShow] = useState(true);
  const mirroring = useMirroring((s) => s.on);
  useEffect(() => { const id = setTimeout(() => setShow(false), mirroring ? 6000 : 2500); return () => clearTimeout(id); }, [mirroring]);
  if (!show || !turned) return null;
  return <p role="status" className="pointer-events-none absolute top-4 left-[30%] z-10 -translate-x-1/2 rounded-full bg-ready px-4 py-2 text-center font-bold whitespace-nowrap text-bg">{t.landscape.turn}{mirroring && `. ${t.landscape.turnMirror}`}</p>;
}

/**
 * The running workout on a phone held sideways: the demonstration on the left, what to do on the right,
 * the controls along the bottom. Same props and actions as the portrait screen; it keeps no workout data.
 */
export function LandscapeScreen({ circuit, timeline, state, now, exMap, actions, videoPaused, onVideoPaused, onShownKind }: PlayerProps) {
  const settings = useSettings();
  const show = useToast((s) => s.show);
  const [kind, setKind] = useState<VisualKind>('animation');
  const [replay, setReplay] = useState(0);
  const v = phaseView(circuit, timeline, state, now, exMap);
  const { p, ex, shown, isRest, paused, held, color, reps, cx, showLog, lastResult, lastWork } = v;
  const amrap = shown?.style === 'amrap';
  const picture = settings?.workoutPicture ?? 'animated';
  const break_ = isRest && p.kind !== 'getReady';
  const count = exercisesLeft(timeline, state);
  const spent = elapsedMs(state, now);
  const side = shown?.side && shown.side !== 'both' ? (shown.side === 'left' ? t.player.left : t.player.right) : undefined;
  const upcoming = v.upcomingId ? exMap.get(v.upcomingId) : undefined;
  const big = reps ? String(state.repsNow ?? p.targetReps ?? 0) : formatClock(v.rem ?? 0);
  const setText = p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : shown && shown.roundsInBlock > 1 ? t.tvLink.set(shown.round, shown.roundsInBlock) : undefined;
  const goal = v.pace ?? v.target ?? (shown?.durationMs && !amrap && !v.closing ? `${Math.round(shown.durationMs / 1000)} s` : undefined);
  const pct = Math.round(v.done * 100);
  const kindShown = (k: VisualKind) => { setKind(k); onShownKind(k); };
  const exit = () => {
    const stays = !useLandscape.getState().turned && innerHeight <= 500;
    leaveLandscape();
    if (stays) show(t.landscape.upright);
  };

  return (
    <div className="px-safe h-full select-none" style={{ background: break_ ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : 'var(--color-bg)' }}>
      <div className="@container-size relative h-full">
        <TurnHint />
        <div className="pb-safe grid h-full grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_max(52px,15cqh)] gap-x-[2cqw] gap-y-2 px-3 pt-2">
          {/* demonstration */}
          <section className="group/demo flex min-h-0 min-w-0 flex-col has-[>div_[data-tall]]:flex-row has-[>div_[data-tall]]:gap-[2cqw]" aria-label={ex?.name}>
            {amrap ? (
              <ol className="my-auto overflow-y-auto text-[clamp(18px,6cqh,44px)] leading-snug font-black">
                {v.block?.exercises.map((x) => <li key={x.id}>{exMap.get(x.exerciseId)?.name} × {x.reps ?? `${x.durationSec} s`}{x.weightKg ? ` · ${x.weightKg}\u00a0kg` : ''}</li>)}
              </ol>
            ) : ex && picture !== 'none' ? (
              <div onClick={actions.togglePause} className="min-h-0 min-w-0 flex-1">
                <ExerciseVisual key={ex.id} exercise={ex} paused={paused || (videoPaused && kind === 'animation')} videoPaused={videoPaused} still={picture === 'still'} replay={replay} onShown={kindShown}
                  speed={settings?.animationSpeed ?? 1} periodSec={settings?.syncAnimationToTempo && shown?.style === 'reps' ? SEC_PER_REP : undefined} className="size-full" />
              </div>
            ) : <div className="flex min-h-0 flex-1 items-center text-[clamp(18px,6cqh,44px)] leading-tight font-bold">{v.closing && t.player.closingText}</div>}
            {ex && !amrap && (
              <div className={`flex shrink-0 items-center gap-1 pt-1 group-has-[[data-tall]]/demo:min-w-0 group-has-[[data-tall]]/demo:flex-1 group-has-[[data-tall]]/demo:flex-col group-has-[[data-tall]]/demo:items-start group-has-[[data-tall]]/demo:justify-center ${picture === 'none' ? 'mb-auto' : ''}`}>
                <div key={ex.id} className="exercise-in min-w-0 flex-1 group-has-[[data-tall]]/demo:w-full group-has-[[data-tall]]/demo:flex-none">
                  <h1 className={`line-clamp-2 group-has-[[data-tall]]/demo:line-clamp-4 leading-[1.1] font-black text-balance ${ex.name.length > 24 ? 'text-[clamp(15px,4.6cqh,30px)]' : 'text-[clamp(19px,6.4cqh,44px)]'}`}>
                    {ex.name}
                  </h1>
                  <p className="truncate text-[clamp(12px,3.5cqh,20px)] text-muted">
                    {isRest && <b className="text-text">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp} · </b>}
                    {[v.exercise && t.landscape.exercise(v.exercise.n, v.exercise.of), ...ex.primaryMuscles.slice(0, 3).map(muscleLabel)].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {picture === 'animated' && <DemoTools id={ex.id} shown={kind} paused={videoPaused} onPaused={onVideoPaused} onReplay={() => setReplay((n) => n + 1)} />}
              </div>
            )}
          </section>

          {/* what to do now */}
          <section className="flex min-h-0 min-w-0 flex-col">
            <div className="-mt-1 -mr-2 flex shrink-0 items-center">
              <p className="min-w-0 flex-1 truncate text-[clamp(15px,5cqh,34px)] font-black tracking-wide" style={{ color: held ? 'var(--color-done)' : color }}>
                {held ? t.tvLink.heldShort : paused ? t.player.pausedShort : v.label}
              </p>
              {ex && !amrap && <InfoButton exerciseId={ex.id} name={ex.name} onOpen={() => actions.openInfo(ex.id, cx?.notes)} className="!w-11" />}
              <AirPlayButton inWorkout />
              <button onClick={actions.menu} aria-label={t.player.more} className="h-12 w-11 shrink-0 text-xl leading-none">⋯</button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[1cqh] overflow-hidden">
              {(setText || side || reps) && <p className="text-[clamp(15px,5cqh,32px)] leading-tight font-bold">{[setText, side].filter(Boolean).join(' · ')}{reps && <span role="timer" className="font-semibold text-muted tabular-nums"> {setText || side ? '· ' : ''}{formatClock(spent + 999)}{spent < 60_000 ? ' s' : ''}</span>}</p>}
              {!held && (
                <div className="flex w-full items-center justify-between">
                  {reps ? <Round label={t.landscape.repsLess} onClick={() => actions.setReps(Math.max(0, (state.repsNow ?? p.targetReps ?? 0) - 1))}>−</Round> : <Round label={t.player.minus10} onClick={() => actions.adjust(-10_000)}>−10</Round>}
                  <p role={reps ? undefined : 'timer'} aria-label={reps ? `${big} ${t.landscape.repsDone}` : undefined} className={`leading-[.95] font-black tabular-nums ${big.length > 3 ? 'text-[min(28cqh,8.8cqw)]' : 'text-[min(36cqh,15cqw)]'}`} style={{ color }}>{big}</p>
                  {reps ? <Round label={t.landscape.repsMore} onClick={() => actions.setReps((state.repsNow ?? p.targetReps ?? 0) + 1)}>+</Round> : <Round label={t.player.plus10} onClick={() => actions.adjust(10_000)}>+10</Round>}
                </div>
              )}
              <p className={`max-w-full truncate text-[clamp(13px,4cqh,24px)] font-semibold text-muted ${showLog ? '@max-[620px]:hidden' : ''}`}>
                {goal ? (reps ? t.landscape.of : t.landscape.target)(goal) : reps && t.landscape.repsDone}
              </p>
              {showLog ? (
                <div className="flex w-full justify-between rounded-2xl bg-surface p-1" aria-label={`${t.player.logTitle}: ${exMap.get(lastWork!.exerciseId!)?.name}`} role="group">
                  <Stepper tight label={t.builder.reps} value={lastResult!.reps ?? 0} max={200} format={(n) => `${n}×`} onChange={(n) => actions.logLast({ reps: n })} />
                  <Stepper tight label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} max={500} format={(n) => `${n}\u00a0kg`} onChange={(n) => actions.logLast({ weightKg: n })} />
                </div>
              ) : p.style === 'amrap' && p.kind === 'work' ? (
                <button onClick={() => actions.amrapRound(1)} className="min-h-12 w-full rounded-2xl bg-accent text-lg font-black text-on-accent">{t.player.amrapAdd} ({state.results[p.index]?.amrapRounds ?? 0})</button>
              ) : upcoming && (
                <div className="flex w-full min-w-0 items-center gap-2 rounded-2xl bg-surface p-1.5">
                  <ExerciseVisual key={upcoming.id} exercise={upcoming} kind="illustration" small still className="h-[max(32px,10cqh)] !w-[max(57px,17.8cqh)] shrink-0 data-tall:h-[max(45px,14cqh)] data-tall:!w-[max(36px,11.2cqh)] [--visual-radius:6px]" />
                  <p className="line-clamp-2 min-w-0 text-[clamp(13px,3.8cqh,22px)] leading-tight font-semibold"><span className="text-muted">{isRest ? t.landscape.then : t.player.nextUp}: </span>{upcoming.name}</p>
                </div>
              )}
              {break_ && !v.closing && <p className="hidden text-center text-muted @min-[1000px]:block">{t.landscape.recovery}</p>}
            </div>
            <div className="shrink-0">
              <div className="flex items-baseline justify-between gap-2 text-[clamp(12px,3.6cqh,20px)] leading-tight">
                <span className="truncate text-muted">{t.landscape.tally(count.done, count.left)}</span>
                <b className="tabular-nums">{t.landscape.complete(pct)}</b>
              </div>
              <div className="mt-1 h-[max(8px,2.5cqh)] overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t.landscape.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                <div className="h-full rounded-full" style={{ width: `${v.done * 100}%`, background: color }} />
              </div>
            </div>
          </section>

          {/* controls */}
          <nav className="col-span-2 grid grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,2fr)_repeat(2,minmax(0,1fr))] gap-2">
            <Bar label={t.landscape.exitShort} icon={<Icon name="rotate" />} onClick={exit} />
            <Bar label={t.player.prev} icon={<Icon name="previous" />} onClick={actions.previous} />
            {held ? <div className="col-span-4 grid"><Main onClick={actions.next} className="bg-done text-on-done">▶ {t.tvLink.startNext}</Main></div> : <>
              <Bar label={paused ? t.player.play : t.player.pause} icon={paused ? '▶' : '❚❚'} onClick={actions.togglePause} />
              {isRest || p.kind === 'sideSwitch' ? (
                <div className="col-span-3 grid"><Main onClick={actions.next} className="bg-accent text-on-accent">{isRest ? v.skipText : t.player.skipCountdown}</Main></div>
              ) : <>
                <Main onClick={actions.done} className="bg-done text-on-done">✓ {t.landscape.setDone}</Main>
                <Bar label={t.player.skip} icon={<Icon name="skip" />} onClick={actions.skip} />
                <Bar label={t.player.next} icon={<Icon name="next" />} onClick={actions.next} />
              </>}
            </>}
          </nav>
        </div>
      </div>
      <PrefetchExerciseVisual exerciseId={v.upcomingId} />
    </div>
  );
}
