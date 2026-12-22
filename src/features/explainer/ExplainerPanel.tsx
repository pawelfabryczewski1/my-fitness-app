import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExplainer } from '../../data/explainers';
import { useExercise, useSettings } from '../../data/hooks';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { useExplainerUI } from './explainerStore';
import { useCan } from '../../access/session';
import { HowToGuide } from './HowToGuide';
import { AirPlayButton } from '../tv/AirPlayButton';
import { TvFeed } from '../tv/TvFeed';
import { SuggestSheet } from './SuggestSheet';

/** Mounted once in App: shows the explainer of whichever exercise was opened. */
export function ExplainerHost() {
  const id = useExplainerUI((s) => s.exerciseId);
  const ex = useExercise(id);
  if (!id || !ex) return null;
  return <ExplainerPanel ex={ex} />;
}

function ExplainerPanel({ ex }: { ex: Exercise }) {
  const { variant, autoPaused, notes, close, swap } = useExplainerUI();
  const settings = useSettings();
  const e = useExplainer(ex);
  const canEditBuiltIn = useCan('exercises.edit');
  const canTrain = useCan('training.personal');
  const navigate = useNavigate();
  const [suggest, setSuggest] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const [dy, setDy] = useState(0);
  const player = variant === 'player';

  // Escape closes; focus moves into the panel for keyboard and screen readers.
  useEffect(() => {
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') close(false); };
    window.addEventListener('keydown', key);
    sheet.current?.focus();
    return () => window.removeEventListener('keydown', key);
  }, [close]);

  // Swipe down on the handle or header to close.
  const down = (ev: RPointerEvent) => { drag.current = { y: ev.clientY, dy: 0 }; (ev.target as Element).setPointerCapture?.(ev.pointerId); };
  const move = (ev: RPointerEvent) => {
    if (!drag.current) return;
    drag.current.dy = Math.max(0, ev.clientY - drag.current.y);
    setDy(drag.current.dy);
  };
  const up = () => {
    const d = drag.current?.dy ?? 0;
    drag.current = null;
    setDy(0);
    if (d > 90) close(false);
  };

  if (!e) return null;
  const edit = ex.isCustom ? (canTrain ? `/library/${ex.id}/explainer` : null) : canEditBuiltIn ? `/admin/explainers/${ex.id}` : null;
  const openEdit = () => { close(false); if (edit) navigate(edit); };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-scrim/60 min-[900px]:flex-row min-[900px]:justify-end" onClick={() => close(false)}>
      <div
        ref={sheet}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={ex.name}
        onClick={(ev) => ev.stopPropagation()}
        style={dy ? { transform: `translateY(${dy}px)` } : undefined}
        className={`max-[899px]:px-safe flex max-h-[96dvh] flex-col rounded-t-3xl bg-surface outline-none min-[900px]:h-full min-[900px]:max-h-none min-[900px]:w-[440px] min-[900px]:rounded-none min-[900px]:border-l min-[900px]:border-line min-[900px]:pr-[env(safe-area-inset-right)] ${dy ? '' : 'transition-transform'}`}
      >
        <header className="shrink-0 touch-none px-4 pt-2" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div className="mx-auto mb-1 h-1.5 w-12 rounded-full bg-line min-[900px]:hidden" />
          <div className="flex items-center gap-2 pb-2">
            <div className="min-w-0 flex-1">
              <h2 className="line-clamp-2 font-display text-2xl leading-tight">{ex.name}</h2>
              {player && <p className={`text-sm font-semibold ${autoPaused ? 'text-ready' : 'text-muted'}`}>{autoPaused ? t.explainer.timerPaused : t.explainer.timerRunning}</p>}
            </div>
            <AirPlayButton />
            <button onPointerDown={(ev) => ev.stopPropagation()} onClick={() => close(false)} aria-label={t.explainer.close}
              className="size-12 shrink-0 rounded-full bg-surface-2 text-lg">✕</button>
          </div>
        </header>

        {/* Keyed by exercise: an easier or harder one opens at the top, with its details folded. */}
        <div key={ex.id} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          <TvFeed exerciseId={ex.id} playing />
          <HowToGuide ex={ex} e={e} picture={player ? settings?.workoutPicture ?? 'animated' : 'animated'} notes={notes} onOpen={swap} />
          <div className="mt-6 flex flex-col items-center gap-1">
            {edit && <button onClick={openEdit} className="min-h-12 px-4 font-semibold text-accent">✎ {ex.isCustom ? t.explainer.editMine : t.explainer.editAdmin}</button>}
            {!ex.isCustom && <button onClick={() => setSuggest(true)} className="min-h-12 px-4 text-sm text-muted underline">{t.explainer.suggest}</button>}
          </div>
        </div>

        {player && autoPaused && (
          <div className="pb-safe shrink-0 px-4 pt-2">
            <button onClick={() => close(true)} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.explainer.resume321}</button>
          </div>
        )}
      </div>
      {suggest && <SuggestSheet ex={ex} onClose={() => setSuggest(false)} />}
    </div>
  );
}
