import type { ReactNode } from 'react';
import { elapsedMs } from '../../domain/clock/playerClock';
import { exercisesLeft, setsDone } from '../../domain/tv/scene';
import { t } from '../../i18n/en';
import { Icon } from '../../ui/Icon';
import { Stepper } from '../../ui/Stepper';
import { InfoButton } from '../explainer/InfoButton';
import type { PlayerProps } from '../player/PlayerScreen';
import { phaseView } from '../player/phaseView';
import { formatClock } from '../player/RingClock';
import { AirPlayButton, TvOn } from './AirPlayButton';

const Move = ({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) => (
  <button onClick={onClick} className="flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl bg-surface-2 active:bg-line short:min-h-16 sideways:min-h-14">
    <span aria-hidden className="flex h-7 items-center">{icon}</span>
    <span className="text-[13px] font-semibold min-[360px]:text-[15px]">{label}</span>
  </button>
);

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0 text-center">
    <dd className="text-xl font-black tabular-nums">{value}</dd>
    <dt className="truncate text-[12px] text-muted min-[360px]:text-[13px]">{label}</dt>
  </div>
);

/** The phone while the TV shows the workout: no video, only what you need to control it without looking for it. */
export function TvController({ circuit, timeline, state, now, exMap, actions }: PlayerProps) {
  const v = phaseView(circuit, timeline, state, now, exMap);
  const { p, ex, shown, isRest, paused, held, color, reps, cx, showLog, lastWork, lastResult } = v;
  const sets = setsDone(timeline, state);
  const left = exercisesLeft(timeline, state).left;
  const side = shown?.side && shown.side !== 'both' ? (shown.side === 'left' ? t.player.left : t.player.right) : undefined;
  const upcoming = v.upcomingId ? exMap.get(v.upcomingId)?.name : undefined;
  const spent = elapsedMs(state, now);
  const break_ = isRest && p.kind !== 'getReady';
  return (
    <div className="pt-safe pb-safe px-safe flex h-full flex-col select-none" style={{ background: break_ ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : undefined }}>
      <div className="shrink-0 px-4">
        <div className="flex items-center gap-1">
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{circuit.name}</h1>
          <TvOn />
          <AirPlayButton inWorkout />
          <button onClick={actions.menu} aria-label={t.player.more} className="size-12 shrink-0 text-xl leading-none">⋯</button>
          <button onClick={actions.end} className="-mr-2 min-h-12 shrink-0 rounded-xl px-2 text-lg font-semibold text-danger">{t.player.end}</button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t.nav.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v.done * 100)}>
          <div className="h-full rounded-full" style={{ width: `${v.done * 100}%`, background: color }} />
        </div>
        <dl className="mt-2 grid grid-cols-4 gap-1 [@media(max-height:360px)]:hidden">
          <Fact label={t.tvLink.complete} value={`${Math.round(v.done * 100)}%`} />
          <Fact label={t.tvLink.sets} value={`${sets.done}/${sets.of}`} />
          <Fact label={t.tvLink.exercisesLeft} value={String(left)} />
          <Fact label={t.tvLink.elapsed} value={v.timeText.split(' / ')[0]} />
        </dl>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-4 sideways:grid sideways:grid-cols-2 sideways:gap-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-1 text-center">
          <div className="font-black tracking-widest" style={{ color: held ? 'var(--color-done)' : color }}>
            {held ? t.tvLink.heldShort : paused ? t.player.pausedShort : v.label}{side && p.kind !== 'getReady' && ` · ${side}`}
          </div>
          {isRest && ex && <div className="text-[15px] text-muted">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp}</div>}
          {v.closing && <p className="max-w-md text-xl font-bold text-balance">{t.player.closingText}</p>}
          {ex && (
            <div className="flex max-w-full items-center gap-1">
              <h2 className="line-clamp-2 min-w-0 text-[clamp(22px,6.5vw,34px)] leading-tight font-black text-balance sideways:text-2xl">{shown?.style === 'amrap' ? 'AMRAP' : ex.name}</h2>
              {shown?.style !== 'amrap' && <InfoButton exerciseId={ex.id} name={ex.name} onOpen={() => actions.openInfo(ex.id, cx?.notes)} />}
            </div>
          )}
          <div className="text-[15px] text-muted">
            {[shown && shown.style !== 'emom' && shown.roundsInBlock > 1 ? t.tvLink.set(shown.round, shown.roundsInBlock) : p.style === 'emom' ? t.player.minute(p.round, p.roundsInBlock) : '', v.target].filter(Boolean).join(' · ')}
          </div>
          {/* Repetitions are what counts then, so they are the big number, as on the TV. */}
          {!held && <div role={reps ? undefined : 'timer'} className="text-[clamp(56px,17dvh,136px)] leading-none font-black tabular-nums sideways:text-[min(72px,13dvh)]" style={{ color }}>
            {reps ? <>{state.repsNow ?? p.targetReps ?? '–'}<span className="text-xl text-muted"> reps</span></> : formatClock(v.rem ?? 0)}
          </div>}
          {reps && <div role="timer" className="font-semibold text-muted tabular-nums">{formatClock(spent + 999)}{spent < 60_000 ? ' s' : ''}</div>}
          {!isRest && upcoming && <div className="max-w-full truncate text-[15px] text-muted">{t.tvLink.next(upcoming)}</div>}
        </div>

        <div className="flex shrink-0 flex-col justify-center gap-2">
          {showLog && (
            <div className="rounded-2xl bg-surface p-2">
              <div className="truncate px-1 text-sm text-muted">{t.player.logTitle}: {exMap.get(lastWork!.exerciseId!)?.name}</div>
              <div className="flex justify-between gap-2 short:gap-0">
                <Stepper compact label={t.builder.reps} value={lastResult!.reps ?? 0} max={200} format={(n) => `${n}×`} onChange={(n) => actions.logLast({ reps: n })} />
                <Stepper compact label={t.builder.kg} value={lastResult!.weightKg ?? 0} step={2.5} max={500} format={(n) => `${n}kg`} onChange={(n) => actions.logLast({ weightKg: n })} />
              </div>
            </div>
          )}
          {reps ? <Stepper label={t.tvLink.repsNow} value={state.repsNow ?? p.targetReps ?? 0} max={200} onChange={actions.setReps} /> : (
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 text-[15px] text-muted">{break_ ? t.tvLink.restLength : p.kind === 'getReady' ? t.tvLink.readyLength : t.tvLink.length}</span>
              <button onClick={() => actions.adjust(-10_000)} aria-label={t.player.minus10} className="min-h-12 min-w-20 rounded-xl bg-surface-2 text-lg font-bold active:bg-line">−10 s</button>
              <button onClick={() => actions.adjust(10_000)} aria-label={t.player.plus10} className="min-h-12 min-w-20 rounded-xl bg-surface-2 text-lg font-bold active:bg-line">+10 s</button>
            </div>
          )}
          {p.style === 'amrap' && p.kind === 'work' && <button onClick={() => actions.amrapRound(1)} className="min-h-14 rounded-2xl bg-accent text-xl font-black text-on-accent">{t.player.amrapAdd} ({state.results[p.index]?.amrapRounds ?? 0})</button>}
          {held ? <button onClick={actions.next} className="min-h-24 rounded-3xl bg-done text-3xl font-black text-on-done short:min-h-16 sideways:min-h-14">▶ {t.tvLink.startNext}</button> : <div className="grid grid-cols-2 gap-2">
            <button onClick={actions.togglePause} className="min-h-24 rounded-3xl bg-surface-2 text-2xl font-black active:bg-line short:min-h-16 sideways:min-h-14">{paused ? `▶ ${t.player.play}` : `❚❚ ${t.player.pause}`}</button>
            {isRest || p.kind === 'sideSwitch'
              ? <button onClick={actions.next} className="min-h-24 rounded-3xl bg-accent px-2 text-2xl leading-tight font-black text-on-accent short:min-h-16 sideways:min-h-14">{v.closing ? v.skipText : break_ ? t.tvLink.endRest : t.player.skipCountdown}</button>
              : <button onClick={actions.done} className="min-h-24 rounded-3xl bg-done px-2 text-2xl leading-tight font-black text-on-done short:min-h-16 sideways:min-h-14">✓ {t.tvLink.completeSet}</button>}
          </div>}
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-3xl shrink-0 grid-cols-4 gap-2 px-4 pt-2">
        <Move label={t.player.prev} onClick={actions.previous} icon={<Icon name="previous" />} />
        <Move label={t.player.repeat} onClick={actions.repeat} icon={<Icon name="repeat" />} />
        <Move label={t.player.skip} onClick={actions.skip} icon={<Icon name="skip" />} />
        <Move label={t.player.next} onClick={actions.next} icon={<Icon name="next" />} />
      </div>
    </div>
  );
}
