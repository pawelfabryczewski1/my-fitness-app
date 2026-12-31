import { useSettings } from '../../data/hooks';
import { SEC_PER_REP } from '../../domain/summary/summary';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { elapsedMs, type PlayerState } from '../../domain/clock/playerClock';
import type { VisualKind } from '../../domain/media/exerciseMedia';
import type { Circuit, Exercise, Timeline } from '../../domain/types';
import { Icon } from '../../ui/Icon';
import { Stepper } from '../../ui/Stepper';
import { enterLandscape } from './landscape';
import { RingClock, formatClock } from './RingClock';
import { phaseView } from './phaseView';
import { AirPlayButton, TvOn } from '../tv/AirPlayButton';
import { t } from '../../i18n/en';
import { InfoButton } from '../explainer/InfoButton';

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
  /** Opens the TV screen's window. */
  tv: () => void;
  logLast: (patch: { reps?: number; weightKg?: number }) => void;
  amrapRound: (delta: number) => void;
  /** Repetitions of the running set. */
  setReps: (reps: number) => void;
  /** Opens an exercise's explainer (pauses during work if the setting says so), with the notes for this workout. */
  openInfo: (exerciseId: string, notes?: string) => void;
}

/** The player uses three text sizes: this one, text-xl and the exercise name. The countdown number is on its own. */
const SMALL = 'text-[12px] min-[360px]:text-[14px] sideways:text-base';

function Ctl({ label, onClick, icon }: { label: string; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className="flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-surface-2 active:bg-line sideways:min-h-14">
      <span aria-hidden className="flex h-7 items-center text-xl font-bold">{icon}</span>
      <span className={`font-semibold ${SMALL}`}>{label}</span>
    </button>
  );
}

const Adjust = ({ label, text, onClick }: { label: string; text: string; onClick: () => void }) => (
  <button onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={label} className="size-14 shrink-0 rounded-full bg-surface-2 text-xl font-bold active:bg-line">{text}</button>
);

export interface PlayerProps {
  circuit: Circuit;
  timeline: Timeline;
  state: PlayerState;
  now: number;
  exMap: Map<string, Exercise>;
  actions: PlayerActions;
  /** The demo video was paused on its own, from the ⋯ menu. */
  videoPaused: boolean;
  onVideoPaused: (paused: boolean) => void;
  /** Tells the ⋯ menu which kind of picture is on screen. */
  onShownKind: (kind: VisualKind) => void;
}

export function PlayerScreen({ circuit, timeline, state, now, exMap, actions, videoPaused, onShownKind }: PlayerProps) {
  const settings = useSettings();
  const picture = settings?.workoutPicture ?? 'animated';
  const v = phaseView(circuit, timeline, state, now, exMap);
  const { p, paused, held, color, isRest, shown, ex, block, cx, rem, len, reps, progressText, dose, pace, upcomingId, lastWork, lastResult, showLog, timeText, done } = v;

  return (
    <div className="pt-safe pb-safe px-safe flex h-full flex-col select-none" style={{ background: isRest && p.kind !== 'getReady' ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : undefined }}>
      {/* progress */}
      <div className="px-4">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{circuit.name}</h1>
          <button onClick={() => void enterLandscape()} aria-label={t.landscape.open} className="flex size-12 shrink-0 items-center justify-center max-[359px]:w-11"><Icon name="rotate" /></button>
          <AirPlayButton inWorkout />
          <button onClick={actions.menu} aria-label={t.player.more} className="size-12 shrink-0 text-xl leading-none">⋯</button>
          <button onClick={actions.end} className="-mr-2 min-h-12 shrink-0 rounded-xl px-2 text-xl font-semibold text-danger">{t.player.end}</button>
        </div>
        <div className={`flex items-baseline justify-between gap-3 text-muted ${SMALL}`}>
          <span className="min-w-0 truncate font-semibold">{progressText}</span>
          <TvOn />
          <span className="shrink-0 tabular-nums">{timeText}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t.nav.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(done * 100)}>
          <div className="h-full rounded-full" style={{ width: `${done * 100}%`, background: color }} />
        </div>
      </div>

      {/* phase, and what comes next, on one line above the picture */}
      <div className="flex min-h-9 shrink-0 items-center justify-center gap-2 px-4 text-center text-xl sideways:min-h-7">
        <span className="font-black tracking-widest" style={{ color }}>{held ? t.tvLink.held : paused ? t.player.paused : v.label}</span>
        {!paused && isRest && ex && <span className="font-semibold text-muted">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp}</span>}
        {!paused && shown?.side && shown.side !== 'both' && p.kind !== 'getReady' && (
          <span className="font-black tracking-widest" style={{ color }}>· {shown.side === 'left' ? t.player.left : t.player.right}</span>
        )}
      </div>

      {/* Picture, name, log and ring. Sideways: the picture on the left, the rest beside it. */}
      <div className="flex min-h-0 flex-1 flex-col sideways:grid sideways:grid-cols-[minmax(0,1fr)_minmax(344px,40%)] sideways:grid-rows-[auto_auto_minmax(0,1fr)]">
        {/* Full width at 16:9, the same in work and rest. The ring gives up its space first; the picture shrinks
            only when the ring is at its smallest. An upright picture gets more height. Tapping it pauses (the Pause button is the accessible way). */}
        {picture !== 'none' && ex && (
          <div onClick={actions.togglePause}
            className={`min-h-0 w-full shrink basis-[min(56.25vw,52dvh)] has-[[data-tall]]:basis-[min(125vw,42dvh)] sideways:col-start-1 sideways:row-span-full sideways:h-full [--visual-radius:0px] ${shown?.style === 'amrap' ? 'sideways:hidden' : ''}`}>
            {/* Keyed by exercise: moving on unmounts (stops) the old video and starts the new one from the top.
                Changing the kind only swaps the picture; the timer and results live in the player state. */}
            <ExerciseVisual key={ex.id} exercise={ex} paused={paused} videoPaused={videoPaused} still={picture === 'still'} onShown={onShownKind}
              speed={settings?.animationSpeed ?? 1} periodSec={settings?.syncAnimationToTempo && shown?.style === 'reps' ? SEC_PER_REP : undefined}
              className="size-full" />
          </div>
        )}
        <PrefetchExerciseVisual exerciseId={upcomingId} />

        {shown?.style === 'amrap' ? (
          <div className="min-h-0 shrink-0 px-4 pt-2 text-xl sideways:col-start-1 sideways:row-span-full" onClick={actions.togglePause}>
            <div className="font-black">AMRAP</div>
            <ol>
              {block?.exercises.map((x) => <li key={x.id}>{exMap.get(x.exerciseId)?.name} × {x.reps ?? `${x.durationSec}s`}{x.weightKg ? ` @ ${x.weightKg} kg` : ''}</li>)}
            </ol>
          </div>
        ) : ex && (
          <div onClick={actions.togglePause}
            className={`flex shrink-0 items-center justify-center gap-1 px-3 pt-1 sideways:col-start-2 ${picture === 'none' ? 'flex-1 sideways:col-start-1 sideways:row-span-full' : ''}`}>
            <div className={`line-clamp-2 min-w-0 text-center font-black leading-tight text-balance ${picture === 'none' ? 'text-[clamp(36px,11vw,64px)]' : ex.name.length > 26 ? 'text-[clamp(20px,6vw,34px)]' : 'text-[clamp(24px,7.5vw,40px)]'} ${ex.name.length > 26 ? 'sideways:text-xl' : 'sideways:text-[24px]'} ${showLog ? 'sideways:line-clamp-1' : ''}`}>{ex.name}</div>
            <InfoButton exerciseId={ex.id} name={ex.name} onOpen={() => actions.openInfo(ex.id, cx?.notes)} />
          </div>
        )}
        {v.closing && <p className="flex flex-1 items-center justify-center px-8 text-center text-2xl font-bold text-balance sideways:col-start-1 sideways:row-span-full">{t.player.closingText}</p>}
        {pace && <p className={`shrink-0 px-3 text-center font-bold tabular-nums sideways:col-start-2 ${SMALL}`}>{pace}</p>}

        {/* quick log during rest */}
        {showLog && (
          <div className="mx-3 mt-1 shrink-0 rounded-2xl bg-surface p-2 short:py-1 sideways:col-start-2 sideways:mx-1 sideways:p-1">
            <div className={`truncate px-1 text-muted sideways:sr-only ${SMALL}`}>{t.player.logTitle}: {exMap.get(lastWork!.exerciseId!)?.name}</div>
            <div className="flex justify-between gap-2 short:gap-0">
              <Stepper compact label={t.builder.reps} value={lastResult!.reps ?? 0} min={0} max={200} format={(v) => `${v}×`} onChange={(v) => actions.logLast({ reps: v })} />
              <Stepper compact label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} min={0} max={500} format={(v) => `${v}\u00a0kg`} onChange={(v) => actions.logLast({ weightKg: v })} />
            </div>
          </div>
        )}

        {/* clock, with the target reps and weight */}
        <div className={`flex items-center justify-center gap-4 px-4 pt-2 sideways:col-start-2 sideways:row-start-3 ${reps ? 'shrink-0 grow sideways:min-h-0' : 'min-h-24 flex-1 short:min-h-20 sideways:min-h-0'}`} onClick={actions.togglePause}>
          {reps ? (
            <div className="flex w-full max-w-3xl flex-col items-center gap-1">
              <div className="flex flex-wrap items-baseline justify-center gap-x-3 font-black leading-none tabular-nums">
                {p.targetReps && <span className="text-[min(11dvh,96px)] sideways:text-[56px]">{p.targetReps}<span className="text-xl text-muted"> reps</span></span>}
                {p.weightKg && <span className="text-[min(7dvh,64px)] sideways:text-[40px]">{p.weightKg}<span className="text-xl text-muted"> kg</span></span>}
                <span className="text-xl font-semibold text-muted">{formatClock(elapsedMs(state, now) + 999)}{elapsedMs(state, now) < 60000 ? ' s' : ''}</span>
              </div>
              <button onClick={(e) => { e.stopPropagation(); actions.done(); }} className="mt-1 min-h-20 w-full rounded-3xl bg-done text-4xl font-black text-on-done short:min-h-14 sideways:min-h-14">✓ {t.player.done}</button>
            </div>
          ) : (
            <>
              <Adjust label={t.player.minus10} text="−10" onClick={() => actions.adjust(-10_000)} />
              <div className="flex h-full max-h-[min(36dvh,calc(100vw-180px))] min-w-0 items-center sideways:max-h-none">
                <RingClock fraction={len ? (rem ?? 0) / len : 0} color={color} label={formatClock(rem ?? 0)}
                  caption={p.style === 'amrap' ? `${t.player.amrapRounds}: ${state.results[p.index]?.amrapRounds ?? 0}` : dose} />
              </div>
              <Adjust label={t.player.plus10} text="+10" onClick={() => actions.adjust(10_000)} />
            </>
          )}
        </div>
        {p.style === 'amrap' && (
          <button onClick={() => actions.amrapRound(1)} className="mx-3 mt-2 min-h-16 shrink-0 rounded-3xl bg-accent px-5 text-xl font-black text-on-accent sideways:col-start-2 sideways:row-start-2 sideways:min-h-12">{t.player.amrapAdd}</button>
        )}
      </div>

      {/* Controls. Same five places in every phase; in rest the last two are one button. */}
      <div className="mx-auto grid w-full max-w-3xl shrink-0 grid-cols-[repeat(2,minmax(0,1fr))_minmax(0,1.4fr)_repeat(2,minmax(0,1fr))] gap-2 px-3 pt-3 short:gap-1.5 short:px-2 short:pt-2">
        <Ctl label={t.player.prev} onClick={actions.previous} icon={<Icon name="previous" />} />
        <Ctl label={t.player.repeat} onClick={actions.repeat} icon={<Icon name="repeat" />} />
        <Ctl label={paused ? t.player.play : t.player.pause} onClick={actions.togglePause} icon={paused ? '▶' : '❚❚'} />
        {isRest ? (
          <button onClick={actions.next} className="col-span-2 min-h-[72px] rounded-2xl bg-accent px-2 text-xl font-bold text-on-accent sideways:min-h-14">
            {held ? t.player.skipCountdown : v.skipText}
          </button>
        ) : (
          <>
            <Ctl label={t.player.skip} onClick={actions.skip} icon={<Icon name="skip" />} />
            <Ctl label={t.player.next} onClick={actions.next} icon={<Icon name="next" />} />
          </>
        )}
      </div>
    </div>
  );
}
