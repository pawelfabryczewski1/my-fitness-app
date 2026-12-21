import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { rigFor } from '../../animation/ExerciseAnimation';
import { CLIPS } from '../../animation/rig/clips';
import { useExplainer } from '../../data/explainers';
import { useExercise } from '../../data/hooks';
import { availableTabs, type ExplainerTab } from '../../domain/explainer/explainer';
import type { Exercise, ExerciseExplainer } from '../../domain/types';
import { t } from '../../i18n/en';
import { useExplainerUI } from './explainerStore';
import { useCan } from '../../access/session';
import { BreathTempo, Cues, GuideSection, StepsSection, VideoSection } from './sections';
import { SuggestSheet } from './SuggestSheet';

/** Mounted once in App: shows the explainer of whichever exercise was opened. */
export function ExplainerHost() {
  const id = useExplainerUI((s) => s.exerciseId);
  const ex = useExercise(id);
  if (!id || !ex) return null;
  return <ExplainerPanel ex={ex} />;
}

function ExplainerPanel({ ex }: { ex: Exercise }) {
  const { variant, autoPaused, lastTab, close, swap, setTab } = useExplainerUI();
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
  const canDraw = !!CLIPS[rigFor(ex).clip];
  const tabs = availableTabs(e, canDraw);
  const tab: ExplainerTab | undefined = tabs.includes(lastTab) ? lastTab : tabs[0];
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
        className={`flex max-h-[92vh] flex-col rounded-t-3xl bg-surface outline-none min-[900px]:h-full min-[900px]:max-h-none min-[900px]:w-[440px] min-[900px]:rounded-none min-[900px]:border-l min-[900px]:border-line ${dy ? '' : 'transition-transform'}`}
      >
        <header className="shrink-0 touch-none px-4 pt-2" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-line min-[900px]:hidden" />
          <div className="flex items-center gap-2">
            {player && (
              <span className={`rounded-full px-3 py-1.5 text-sm font-bold ${autoPaused ? 'bg-ready text-bg' : 'bg-surface-2 text-muted'}`}>
                {autoPaused ? `❚❚ ${t.explainer.timerPaused}` : t.explainer.timerRunning}
              </span>
            )}
            {!player && <h2 className="min-w-0 flex-1 font-display text-2xl leading-tight">{ex.name}</h2>}
            {player && <span className="flex-1" />}
            <button onPointerDown={(ev) => ev.stopPropagation()} onClick={() => close(false)} aria-label={t.explainer.close}
              className={`${player ? 'size-14' : 'size-11'} shrink-0 rounded-full bg-surface-2 text-xl`}>✕</button>
          </div>
          {player && <h2 className="mt-1 font-display text-[28px] leading-tight">{ex.name}</h2>}
          {!player && tabs.length > 1 && (
            <div role="tablist" aria-label={t.explainer.tabsLabel} className="mt-3 grid gap-1 rounded-2xl bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
              {tabs.map((k) => (
                <button key={k} role="tab" aria-selected={k === tab} onPointerDown={(ev) => ev.stopPropagation()} onClick={() => setTab(k)}
                  className={`min-h-11 rounded-xl font-semibold ${k === tab ? 'bg-accent text-on-accent' : ''}`}>{t.explainer.tabs[k]}</button>
              ))}
            </div>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-6">
          {player ? <PlayerBody ex={ex} e={e} onOpen={swap} /> : (
            <>
              {!tab && <p className="text-muted">{t.explainer.empty}</p>}
              {tab === 'guide' && <GuideSection ex={ex} e={e} onOpen={swap} />}
              {tab === 'steps' && <StepsSection ex={ex} e={e} />}
              {tab === 'video' && <VideoSection e={e} />}
            </>
          )}
          <div className="mt-6 flex flex-col items-center gap-1">
            {edit && <button onClick={openEdit} className="min-h-12 px-4 font-semibold text-accent">✎ {ex.isCustom ? t.explainer.editMine : t.explainer.editAdmin}</button>}
            {!ex.isCustom && <button onClick={() => setSuggest(true)} className="min-h-12 px-4 text-sm text-muted underline">{t.explainer.suggest}</button>}
          </div>
        </div>

        {player && autoPaused && (
          <div className="pb-safe shrink-0 px-4 pt-2">
            <button onClick={() => close(true)} className="min-h-16 w-full rounded-2xl bg-accent text-xl font-bold text-on-accent">{t.explainer.resume321}</button>
          </div>
        )}
      </div>
      {suggest && <SuggestSheet ex={ex} onClose={() => setSuggest(false)} />}
    </div>
  );
}

/** Readable from arm's length: cues first, diagram, breathing; the full guide folded below. */
function PlayerBody({ ex, e, onOpen }: { ex: Exercise; e: ExerciseExplainer; onOpen: (id: string) => void }) {
  const [full, setFull] = useState(false);
  return (
    <div className="space-y-4">
      <Cues cues={e.cues} big />
      <StepsSection ex={ex} e={e} compact />
      <BreathTempo e={e} big />
      <button onClick={() => setFull((f) => !f)} aria-expanded={full} className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-surface-2 px-4 text-left text-[17px] font-semibold">
        <span>{t.explainer.fullGuide}</span><span aria-hidden>{full ? '▴' : '▾'}</span>
      </button>
      {full && (
        <div className="space-y-6">
          <GuideSection ex={ex} e={e} onOpen={onOpen} skipCues />
          <VideoSection e={e} />
        </div>
      )}
    </div>
  );
}
