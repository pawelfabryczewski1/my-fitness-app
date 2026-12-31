import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { leaveFullScreen, toggleFullScreen, useFullScreen } from '../../app/fullScreen';
import { useExplainer } from '../../data/explainers';
import { useSettings } from '../../data/hooks';
import { elapsedMs, isHeld, type PlayerState } from '../../domain/clock/playerClock';
import type { VisualKind } from '../../domain/media/exerciseMedia';
import { SEC_PER_REP } from '../../domain/summary/summary';
import { exercisesLeft } from '../../domain/tv/scene';
import type { Timeline } from '../../domain/types';
import { t } from '../../i18n/en';
import { useToast } from '../../state/toastStore';
import { canAirPlay } from '../../tv/airplay';
import { useTvLink } from '../../tv/link/phone';
import { Icon, type IconName } from '../../ui/Icon';
import { Kbd } from '../../ui/Kbd';
import { muscleLabel } from '../../ui/labels';
import { useShortcuts } from '../../ui/shortcuts';
import { Stepper } from '../../ui/Stepper';
import { InfoButton } from '../explainer/InfoButton';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { pcUi } from '../pc/pcUi';
import { AirPlayButton } from '../tv/AirPlayButton';
import { DemoTools } from './LandscapeScreen';
import type { PlayerActions, PlayerProps } from './PlayerScreen';
import { phaseView } from './phaseView';
import { formatClock } from './RingClock';

const full = () => void toggleFullScreen().then((ok) => { if (!ok) useToast.getState().show(t.pc.noFullScreen); });

/** The keyboard during a workout. Apart from the layout, so it also works in big-screen view. */
export function PcKeys({ timeline, state, actions }: { timeline: Timeline; state: PlayerState; actions: PlayerActions }) {
  const p = timeline.phases[state.phaseIndex];
  const reps = p.kind === 'work' && p.durationMs === null;
  const by = (d: 1 | -1) => (reps ? actions.setReps(Math.max(0, (state.repsNow ?? p.targetReps ?? 0) + d)) : actions.adjust(d * 10_000));
  useShortcuts({
    Space: actions.togglePause,
    ArrowRight: actions.next,
    ArrowLeft: actions.previous,
    r: actions.repeat,
    // In a rest there is no set to finish: a second press of Enter must not cut the rest short.
    Enter: () => { if (p.kind === 'work') actions.done(); else if (isHeld(timeline, state)) actions.next(); },
    '+': () => by(1),
    '-': () => by(-1),
    f: full,
  });
  useEffect(() => leaveFullScreen, []);
  return null;
}

const Top = ({ children, onClick, pressed, className = 'bg-surface-2' }: { children: ReactNode; onClick: () => void; pressed?: boolean; className?: string }) => (
  <button onClick={onClick} aria-pressed={pressed} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 font-semibold ${className}`}>{children}</button>
);
const Key = ({ label, icon, hint, onClick, className = 'bg-surface-2' }: { label: string; icon?: IconName; hint?: string; onClick: () => void; className?: string }) => (
  <button onClick={onClick} className={`flex min-w-0 items-center justify-center gap-2.5 rounded-2xl px-3 text-[clamp(16px,1.1cqw,22px)] font-bold ${className}`}>
    {icon && <Icon name={icon} className="size-6 shrink-0" />}<span className="truncate">{label}</span>{hint && <Kbd>{hint}</Kbd>}
  </button>
);
const Step = ({ label, text, hint, onClick }: { label: string; text: string; hint: string; onClick: () => void }) => (
  <button onClick={onClick} aria-label={label} className="flex min-h-14 min-w-26 items-center justify-center gap-2 rounded-2xl bg-surface-2 px-3 text-lg font-bold">{text}<Kbd>{hint}</Kbd></button>
);

/**
 * The running workout on a PC: the landscape layout with more room (D169). The demonstration on the left, what to do
 * now on the right, the controls with their keys along the bottom. Same props, view and actions as the other layouts;
 * it keeps no workout data, so a smaller window can go back to them at any moment.
 */
export function PcPlayer({ circuit, timeline, state, now, exMap, actions, videoPaused, onVideoPaused, onShownKind }: PlayerProps) {
  const settings = useSettings();
  const isFull = useFullScreen();
  const tv = useTvLink((s) => s.status);
  const [kind, setKind] = useState<VisualKind>('animation');
  const [replay, setReplay] = useState(0);
  const kindShown = useCallback((k: VisualKind) => { setKind(k); onShownKind(k); }, [onShownKind]);
  const v = phaseView(circuit, timeline, state, now, exMap);
  const { p, ex, shown, isRest, paused, held, color, reps, cx, showLog, lastResult, lastWork } = v;
  const cue = useExplainer(ex)?.cues[0] ?? ex?.formCues[0];
  const amrap = shown?.style === 'amrap';
  const picture = settings?.workoutPicture ?? 'animated';
  const break_ = isRest && p.kind !== 'getReady';
  const count = exercisesLeft(timeline, state);
  const spent = elapsedMs(state, now);
  const side = shown?.side && shown.side !== 'both' ? (shown.side === 'left' ? t.player.left : t.player.right) : undefined;
  const upcoming = v.upcomingId ? exMap.get(v.upcomingId) : undefined;
  const now_ = state.repsNow ?? p.targetReps ?? 0;
  const big = reps ? String(now_) : formatClock(v.rem ?? 0);
  const setText = p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : shown && shown.roundsInBlock > 1 ? t.tvLink.set(shown.round, shown.roundsInBlock) : undefined;
  const goal = v.pace ?? v.target ?? (shown?.durationMs && !amrap && !v.closing ? `${Math.round(shown.durationMs / 1000)} s` : undefined);
  const pct = Math.round(v.done * 100);

  return (
    <div className="h-full select-none" style={{ background: break_ ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : 'var(--color-bg)' }}
      // After a click the keyboard goes back to the workout: Space pauses, it doesn't press the same button again.
      onClick={(e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur(); }}>
      <div className="@container-size mx-auto flex h-full max-w-[2560px] flex-col gap-4 px-[clamp(16px,2vw,48px)] py-4">
        <header className="shrink-0">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-lg"><b className="text-xl font-black">{circuit.name}</b><span className="ml-4 text-muted">{v.progressText}</span></p>
            {canAirPlay() && <AirPlayButton inWorkout />}
            <Top onClick={actions.tv} pressed={tv === 'on'} className={tv === 'on' ? 'bg-accent text-on-accent' : undefined}>{tv === 'on' ? t.pc.tvOn : t.pc.showOnTv}</Top>
            <Top onClick={full} pressed={isFull}>{isFull ? t.pc.exitFullScreen : t.pc.fullScreen}<Kbd>F</Kbd></Top>
            <Top onClick={() => pcUi.setState({ shortcuts: true })}>{t.pc.shortcuts}<Kbd>?</Kbd></Top>
            <button onClick={actions.menu} aria-label={t.player.more} className="size-11 shrink-0 rounded-xl bg-surface-2 text-xl leading-none">⋯</button>
            <Top onClick={actions.end} className="text-danger">{t.player.end}</Top>
          </div>
          <div className="mt-3 flex items-center gap-4">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t.landscape.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="h-full rounded-full" style={{ width: `${v.done * 100}%`, background: color }} />
            </div>
            <span className="shrink-0 text-[15px] text-muted tabular-nums">{t.landscape.tally(count.done, count.left)} · {v.timeText}</span>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)] gap-[clamp(20px,2.4cqw,56px)]">
          <section className="relative min-h-0 min-w-0" aria-label={ex?.name}>
            {amrap ? (
              <ol className="flex h-full flex-col justify-center overflow-y-auto text-[clamp(24px,3cqw,60px)] leading-snug font-black">
                {v.block?.exercises.map((x) => <li key={x.id}>{exMap.get(x.exerciseId)?.name} × {x.reps ?? `${x.durationSec} s`}{x.weightKg ? ` · ${x.weightKg}\u00a0kg` : ''}</li>)}
              </ol>
            ) : ex && picture !== 'none' ? (
                <div onClick={actions.togglePause} className="size-full cursor-pointer overflow-hidden rounded-3xl [--visual-radius:1.5rem]">
                  <ExerciseVisual key={ex.id} exercise={ex} paused={paused || (videoPaused && kind === 'animation')} videoPaused={videoPaused} still={picture === 'still'} replay={replay} onShown={kindShown}
                    speed={settings?.animationSpeed ?? 1} periodSec={settings?.syncAnimationToTempo && shown?.style === 'reps' ? SEC_PER_REP : undefined} className="size-full" />
                </div>
            ) : v.closing ? <p className="flex h-full items-center text-[clamp(24px,3cqw,60px)] leading-snug font-bold text-balance">{t.player.closingText}</p> : null}
          </section>

          <section className="flex min-h-0 min-w-0 flex-col gap-[1.6cqh]">
            <div className="shrink-0">
              <div className="flex min-h-12 items-center justify-between gap-2">
              <p className="min-w-0 text-[clamp(18px,2.6cqh,34px)] leading-tight font-black tracking-wide" style={{ color: held ? 'var(--color-done)' : color }}>
                {held ? t.tvLink.heldShort : paused ? t.player.pausedShort : v.label}{side && p.kind !== 'getReady' && ` · ${side}`}
              </p>
              {ex && !amrap && picture === 'animated' && <DemoTools id={ex.id} shown={kind} paused={videoPaused} onPaused={onVideoPaused} onReplay={() => setReplay((n) => n + 1)} />}
              </div>
              {ex && !amrap && (
                <div className="mt-1 flex items-start gap-2">
                  <h1 key={ex.id} className={`exercise-in line-clamp-2 min-w-0 flex-1 leading-[1.1] font-black text-balance ${ex.name.length > 24 ? 'text-[clamp(24px,4.2cqh,60px)]' : 'text-[clamp(28px,5.4cqh,80px)]'}`}>{ex.name}</h1>
                  <InfoButton exerciseId={ex.id} name={ex.name} onOpen={() => actions.openInfo(ex.id, cx?.notes)} />
                </div>
              )}
              <p className="mt-1 text-[clamp(15px,2.2cqh,28px)] text-muted">
                {[isRest && !v.closing && (state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp), setText, goal && (reps ? goal : t.landscape.target(goal)), ...(ex && !amrap ? ex.primaryMuscles.slice(0, 2).map(muscleLabel) : [])].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-between gap-3">
              {held ? <p className="text-[clamp(18px,2.6cqh,34px)] font-semibold text-muted">{t.player.sayHeld}</p> : <>
                <div className="min-w-0">
                  <p role={reps ? undefined : 'timer'} className={`leading-[.95] font-black tabular-nums ${big.length > 3 ? 'text-[min(24cqh,10.5cqw)]' : 'text-[min(34cqh,17cqw)]'}`} style={{ color }}>{big}</p>
                  {reps && <p className="text-[clamp(16px,2.4cqh,30px)] font-semibold text-muted">reps · <span role="timer" className="tabular-nums">{formatClock(spent + 999)}{spent < 60_000 ? ' s' : ''}</span></p>}
                </div>
                <div className="flex shrink-0 flex-col gap-2">
                  {reps ? <><Step label={t.landscape.repsMore} text="+1" hint="+" onClick={() => actions.setReps(now_ + 1)} /><Step label={t.landscape.repsLess} text="−1" hint="−" onClick={() => actions.setReps(Math.max(0, now_ - 1))} /></>
                    : <><Step label={t.player.plus10} text="+10" hint="+" onClick={() => actions.adjust(10_000)} /><Step label={t.player.minus10} text="−10" hint="−" onClick={() => actions.adjust(-10_000)} /></>}
                </div>
              </>}
            </div>
            <div className="shrink-0 space-y-[1.6cqh]">
              {showLog ? (
                <div className="rounded-2xl bg-surface p-3" role="group" aria-label={`${t.player.logTitle}: ${exMap.get(lastWork!.exerciseId!)?.name}`}>
                  <p className="mb-1 truncate text-[15px] text-muted">{t.player.logTitle}: {exMap.get(lastWork!.exerciseId!)?.name}</p>
                  <div className="flex flex-wrap justify-between gap-2">
                    <Stepper compact label={t.builder.reps} value={lastResult!.reps ?? 0} max={200} format={(n) => `${n}×`} onChange={(n) => actions.logLast({ reps: n })} />
                    <Stepper compact label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} max={500} format={(n) => `${n}\u00a0kg`} onChange={(n) => actions.logLast({ weightKg: n })} />
                  </div>
                </div>
              ) : p.style === 'amrap' && p.kind === 'work' ? (
                <button onClick={() => actions.amrapRound(1)} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-black text-on-accent">{t.player.amrapAdd} ({state.results[p.index]?.amrapRounds ?? 0})</button>
              ) : cue && !amrap && <p className="line-clamp-2 text-[clamp(16px,2.3cqh,28px)] leading-snug">{cue}</p>}
              {upcoming && (
                <div className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-3">
                  <ExerciseVisual key={upcoming.id} exercise={upcoming} kind="illustration" small still className="h-[clamp(56px,10cqh,130px)] !w-[clamp(100px,17.8cqh,231px)] shrink-0 data-tall:!w-[clamp(56px,10cqh,130px)] [--visual-radius:10px]" />
                  <p className="min-w-0"><span className="block text-[clamp(14px,1.8cqh,22px)] text-muted">{isRest ? t.landscape.then : t.player.nextUp}</span><b className="line-clamp-2 text-[clamp(18px,2.7cqh,34px)] leading-tight">{upcoming.name}</b></p>
                </div>
              )}
            </div>
          </section>
        </div>

        <nav className="grid h-[clamp(60px,8.5cqh,96px)] shrink-0 grid-cols-[repeat(2,minmax(0,1fr))_repeat(2,minmax(0,1.7fr))_repeat(2,minmax(0,1fr))] gap-3">
          <Key label={t.player.prev} icon="previous" hint="←" onClick={actions.previous} />
          <Key label={t.player.repeat} icon="repeat" hint="R" onClick={actions.repeat} />
          {held ? <Key label={`▶ ${t.tvLink.startNext}`} hint={t.pc.keys.space} onClick={actions.next} className="col-span-4 bg-done text-on-done" /> : <>
            <Key label={paused ? `▶ ${t.player.play}` : `❚❚ ${t.player.pause}`} hint={t.pc.keys.space} onClick={actions.togglePause} className={reps || p.kind !== 'work' ? undefined : 'bg-accent text-on-accent'} />
            {isRest || p.kind === 'sideSwitch'
              ? <Key label={isRest ? v.skipText : t.player.skipCountdown} hint="→" onClick={actions.next} className="col-span-3 bg-accent text-on-accent" />
              : <>
                <Key label={`✓ ${t.landscape.setDone}`} hint={t.pc.keys.enter} onClick={actions.done} className={reps ? 'bg-done text-on-done' : undefined} />
                <Key label={t.player.skip} icon="skip" onClick={actions.skip} />
                <Key label={t.player.next} icon="next" hint="→" onClick={actions.next} />
              </>}
          </>}
        </nav>
      </div>
      <PrefetchExerciseVisual exerciseId={v.upcomingId} />
    </div>
  );
}
