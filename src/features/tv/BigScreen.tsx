import { useExplainer } from '../../data/explainers';
import { useSettings } from '../../data/hooks';
import { elapsedMs } from '../../domain/clock/playerClock';
import { t } from '../../i18n/en';
import { Icon } from '../../ui/Icon';
import { ExerciseVisual, PrefetchExerciseVisual } from '../media/ExerciseVisual';
import { phaseView } from '../player/phaseView';
import type { PlayerProps } from '../player/PlayerScreen';
import { formatClock } from '../player/RingClock';
import { useTv } from '../../tv/airplay';

const Btn = ({ label, onClick, children, className = 'bg-surface-2' }: { label: string; onClick: () => void; children?: React.ReactNode; className?: string }) => (
  <button onClick={onClick} aria-label={label} className={`flex min-h-12 min-w-12 flex-1 items-center justify-center rounded-xl px-2 font-bold ${className}`}>{children ?? label}</button>
);

/**
 * The running workout for a mirrored TV: everything readable from across the room, sized from the
 * screen's height. Leaves out what is only for the phone, such as logged weights and your own notes.
 */
export function BigScreen({ circuit, timeline, state, now, exMap, actions, videoPaused, onShownKind }: PlayerProps) {
  const settings = useSettings();
  const v = phaseView(circuit, timeline, state, now, exMap);
  const { p, ex, shown, isRest, paused, held, color, reps } = v;
  const steps = useExplainer(ex)?.steps.slice(0, 3) ?? [];
  const amrap = shown?.style === 'amrap';
  const picture = settings?.workoutPicture ?? 'animated';
  const side = shown?.side && shown.side !== 'both' ? (shown.side === 'left' ? t.player.left : t.player.right) : undefined;
  return (
    <div className="pt-safe pb-safe flex h-full flex-col gap-[1.5vmin] select-none"
      style={{ paddingInline: 'max(12px, env(safe-area-inset-left), env(safe-area-inset-right))', background: isRest && p.kind !== 'getReady' ? 'color-mix(in srgb, var(--color-rest) 14%, var(--color-bg))' : undefined }}>
      <div className="shrink-0 pt-2">
        <div className="flex items-baseline justify-between gap-4 text-[clamp(14px,4.200vmin,34px)] leading-tight font-semibold">
          <span className="shrink-0 font-black tracking-wider" style={{ color }}>{held ? t.tvLink.heldShort : paused ? t.player.pausedShort : v.label}{side && p.kind !== 'getReady' && ` · ${side}`}</span>
          <span className="min-w-0 truncate text-muted">{v.progressText}</span>
          <span className="shrink-0 text-muted tabular-nums">{v.timeText}</span>
        </div>
        <div className="mt-1.5 h-[max(6px,1.500vmin)] overflow-hidden rounded-full bg-line" role="progressbar" aria-label={t.nav.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v.done * 100)}>
          <div className="h-full rounded-full" style={{ width: `${v.done * 100}%`, background: color }} />
        </div>
      </div>

      <div onClick={actions.togglePause} className="flex min-h-0 flex-1 flex-col gap-[2vmin] landscape:grid landscape:grid-cols-[minmax(0,1.500fr)_minmax(0,1fr)] landscape:gap-[3vmin]">
        {amrap ? (
          <ol className="min-h-0 self-center overflow-hidden text-[clamp(20px,7vmin,60px)] leading-tight font-black">
            {v.block?.exercises.map((x) => <li key={x.id}>{exMap.get(x.exerciseId)?.name} × {x.reps ?? `${x.durationSec}s`}</li>)}
          </ol>
        ) : ex && picture !== 'none' ? (
          <ExerciseVisual key={ex.id} exercise={ex} paused={paused} videoPaused={videoPaused} still={picture === 'still'} onShown={onShownKind}
            speed={settings?.animationSpeed ?? 1} className="aspect-[var(--media-ratio,16/9)] max-h-[45dvh] w-full shrink-0 landscape:aspect-auto landscape:h-full landscape:max-h-none" />
        ) : <p className="flex items-center text-[clamp(20px,7vmin,60px)] leading-tight font-bold text-balance">{v.closing && t.player.closingText}</p>}
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-[2vmin] overflow-hidden text-center landscape:text-left">
          <div className="shrink-0">
            {isRest && ex && <div className="text-[clamp(14px,4.500vmin,36px)] font-semibold text-muted">{state.phaseIndex === 0 ? t.player.firstUp : t.player.nextUp}</div>}
            {ex && !amrap && <h1 className="line-clamp-2 text-[clamp(22px,8vmin,76px)] leading-[1.05] font-black text-balance">{ex.name}</h1>}
            {v.target && (!reps || isRest) && <div className="mt-1 text-[clamp(16px,5.500vmin,48px)] leading-tight font-bold">{v.target}</div>}
          </div>
          {reps ? (
            <div className="shrink-0 leading-none font-black tabular-nums">
              <span className="text-[clamp(56px,22vmin,220px)]" style={{ color }}>{p.targetReps ?? ''}</span>
              <span className="text-[clamp(18px,6vmin,56px)]"> {p.targetReps ? 'reps' : ''}{p.weightKg ? ` · ${p.weightKg}\u00a0kg` : ''}</span>
              <div className="mt-1 text-[clamp(14px,4.500vmin,36px)] font-semibold text-muted">{formatClock(elapsedMs(state, now) + 999)}{elapsedMs(state, now) < 60000 ? ' s' : ''}</div>
            </div>
          ) : (
            <div role="timer" className="shrink-0 text-[clamp(72px,30vmin,300px)] leading-[.9] font-black tabular-nums" style={{ color }}>{formatClock(v.rem ?? 0)}</div>
          )}
          {!amrap && steps.length > 0 && (
            <ol className="min-h-0 space-y-[.6vmin] overflow-hidden text-left text-[clamp(13px,3.600vmin,30px)] leading-snug text-muted">
              {steps.map((s, i) => <li key={i} className="line-clamp-2 sideways:nth-3:hidden">{i + 1}. {s}</li>)}
            </ol>
          )}
        </div>
      </div>

      <p className="shrink-0 text-center text-sm text-muted landscape:hidden">{t.tv.turn}</p>
      <div className="mx-auto flex w-full max-w-3xl shrink-0 gap-2 pb-2">
        <Btn label={t.tv.bigOff} onClick={() => useTv.setState({ bigScreen: false })}>{t.tv.exit}</Btn>
        <Btn label={t.player.more} onClick={actions.menu}>⋯</Btn>
        <Btn label={t.player.prev} onClick={actions.previous}><Icon name="previous" /></Btn>
        <Btn label={paused ? t.player.play : t.player.pause} onClick={actions.togglePause}>{paused ? '▶' : '❚❚'}</Btn>
        {p.style === 'amrap' && p.kind === 'work' && <Btn label={t.player.amrapAdd} onClick={() => actions.amrapRound(1)} className="bg-surface-2">+1</Btn>}
        {reps ? <Btn label={t.player.done} onClick={actions.done} className="grow-[2] bg-done text-on-done">✓ {t.player.done}</Btn>
          : <Btn label={t.player.next} onClick={actions.next} className="bg-accent text-on-accent"><Icon name="next" /></Btn>}
      </div>
      <PrefetchExerciseVisual exerciseId={v.upcomingId} />
    </div>
  );
}
