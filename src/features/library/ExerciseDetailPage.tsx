import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExerciseVisual, useChosenKind } from '../media/ExerciseVisual';
import { KIND_ICON } from '../media/kindIcon';
import { useExerciseVisuals } from '../../data/exerciseMedia';
import { availableKinds, type VisualKind } from '../../domain/media/exerciseMedia';
import { useCircuits, useEquipment, useExercise } from '../../data/hooks';
import { circuitsRepo, exercisesRepo } from '../../data/repositories';
import { addOverrides, createBlock, createCircuitExercise } from '../../domain/circuit/factory';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { uploadedAssetId } from '../../domain/exercise/custom';
import { useLibraryStore } from '../../state/libraryStore';
import { Tag } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { toast } from '../../state/toastStore';
import { muscleLabel } from '../../ui/labels';
import { t } from '../../i18n/en';
import { AirPlayButton } from '../tv/AirPlayButton';
import { TvFeed } from '../tv/TvFeed';
import { InfoButton } from '../explainer/InfoButton';
import { MyProgress } from '../history/MyProgress';
import { openExplainer } from '../explainer/explainerStore';
import { useExplainer } from '../../data/explainers';

const SPEEDS = [0.5, 1, 1.5];

export function ExerciseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const ex = useExercise(id);
  const equipment = useEquipment();
  const markViewed = useLibraryStore((s) => s.markViewed);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const circuits = useCircuits();
  const [addOpen, setAddOpen] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const explainer = useExplainer(ex ?? undefined);
  const assetId = ex ? uploadedAssetId(ex) : undefined;
  const visuals = useExerciseVisuals(id);
  const kinds = availableKinds(visuals);
  const chosen = useChosenKind(visuals);
  const [tab, setTab] = useState<VisualKind>();
  /** The tab you picked, else what your settings choose (video / illustration / animation). */
  const shownKind = tab && kinds.includes(tab) ? tab : chosen;
  const license = useLiveQuery(async () => (assetId ? (await db.media.get(assetId))?.license : undefined), [assetId]);

  useEffect(() => {
    if (id) markViewed(id);
  }, [id, markViewed]);

  const back = () => (history.length > 1 ? navigate(-1) : navigate('/library'));

  if (ex === undefined && id) {
    return <div className="p-6 text-muted">…</div>;
  }
  if (!ex || ex.deletedAt) return <EmptyState page icon="exercises" title={t.detail.notFound} text={t.ui.notFoundText} actions={[{ label: t.ui.empty.allExercises, to: '/library' }]} />;

  const eqLabels = ex.equipmentKeys.map((k) => equipment?.find((e) => e.key === k)?.label ?? k);
  const dose = ex.defaultMode === 'time' ? t.detail.seconds(ex.defaultDurationSec ?? 30) : t.detail.reps(ex.defaultReps ?? 10);

  return (
    <div className="h-full overflow-y-auto pb-8">
      <header className="pt-safe sticky top-0 z-10 flex items-center justify-between bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={back} className="min-h-12 min-w-12 px-3 text-lg text-accent">‹ {t.detail.back}</button>
        <button
          onClick={async () => { await exercisesRepo.toggleFavorite(ex.id); toast(ex.isFavorite ? t.ui.done.unfavorite(ex.name) : t.ui.done.favorite(ex.name)); }}
          className={`min-h-12 rounded-full px-4 text-base font-semibold ${ex.isFavorite ? 'text-accent' : 'text-muted'}`}
          aria-pressed={ex.isFavorite}
        >
          {ex.isFavorite ? `★ ${t.detail.unfavorite}` : `☆ ${t.detail.favorite}`}
        </button>
      </header>

      <div className="mx-4 rounded-3xl bg-surface p-4">
        {kinds.length > 1 && (
          <div className="mb-3 grid gap-1 rounded-xl bg-bg p-1" style={{ gridTemplateColumns: `repeat(${kinds.length}, 1fr)` }} role="tablist" aria-label={t.media.available}>
            {kinds.map((k) => (
              <button key={k} role="tab" aria-selected={shownKind === k} onClick={() => setTab(k)}
                className={`min-h-11 rounded-lg text-[15px] font-semibold ${shownKind === k ? 'bg-accent text-on-accent' : 'text-muted'}`}>
                <span aria-hidden className="mr-1">{KIND_ICON[k]}</span>{t.media.kindShort[k]}
              </button>
            ))}
          </div>
        )}
        <button className="block w-full" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.detail.play : t.detail.pause}>
          {/* Video and illustration keep their own aspect ratio (16:9 unless the file is a realistic one); the animation stays square. */}
          <ExerciseVisual exercise={ex} kind={shownKind} paused={paused} speed={speed}
            className={shownKind === 'animation' ? 'mx-auto aspect-square w-full max-w-80' : 'mx-auto aspect-[var(--media-ratio,16/9)] max-h-[60vh] w-full bg-white rounded-xl'} />
        </button>
        {shownKind !== 'illustration' && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <button onClick={() => setPaused((p) => !p)} className="min-h-12 rounded-xl bg-surface-2 px-5 font-semibold">
              {paused ? `▶ ${t.detail.play}` : `❚❚ ${t.detail.pause}`}
            </button>
            {shownKind === 'video' && <AirPlayButton />}
            {shownKind === 'animation' && (
              <div className="flex gap-1">
                {SPEEDS.map((s) => (
                  <button key={s} onClick={() => setSpeed(s)} aria-pressed={speed === s} className={`min-h-12 min-w-14 rounded-xl font-semibold ${speed === s ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
                    {s}x
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <TvFeed exerciseId={ex.id} playing={!paused} />
        <p className="mt-2 text-center text-[13px] text-muted">{shownKind === 'animation' ? (license ? t.detail.uploadNote(t.editor.licenses[license.type]) : t.detail.rigNote) : visuals?.[shownKind]?.style === 'realistic' ? t.media.realisticNote[shownKind] : t.media.detailNote[shownKind]}</p>
        <div className="mt-2 flex justify-center gap-3 text-[13px]">
          {(['video', 'illustration'] as const).map((k) => (
            <span key={k} className={kinds.includes(k) ? 'text-done' : 'text-muted'}>
              {kinds.includes(k) ? '●' : '○'} {kinds.includes(k) ? t.media.has(t.media.kindShort[k]) : t.media.missing(t.media.kindShort[k])}
            </span>
          ))}
        </div>
      </div>

      <div className="px-4 pt-5">
        <div className="flex items-start gap-1">
          <h1 className="flex-1 text-3xl font-bold leading-tight">{ex.name}</h1>
          <InfoButton exerciseId={ex.id} name={ex.name} />
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          {ex.isCustom && <Tag strong>{t.detail.custom}</Tag>}
          <Tag strong>{t.difficulty[ex.difficulty]}</Tag>
          <Tag strong>{dose}{ex.isUnilateral ? ` · ${t.detail.perSide}` : ''}</Tag>
          {eqLabels.map((l) => <Tag key={l}>{l}</Tag>)}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {ex.primaryMuscles.map((m) => <Tag key={m} strong>{muscleLabel(m)}</Tag>)}
          {ex.secondaryMuscles.map((m) => <Tag key={m}>{muscleLabel(m)}</Tag>)}
        </div>

        <button onClick={() => setAddOpen(true)} className="mt-5 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">
          + {t.detail.addToCircuit}
        </button>
        {addedTo && <p className="mt-2 text-center text-done" role="status">{t.detail.addedTo(addedTo)}</p>}
        <div className={`mt-3 grid gap-2 ${ex.isCustom ? 'grid-cols-3' : 'grid-cols-1'}`}>
          {ex.isCustom && <button onClick={() => navigate(`/library/${ex.id}/edit`)} className="min-h-12 rounded-xl bg-surface-2 font-semibold">✎ {t.detail.edit}</button>}
          <button
            onClick={async () => { const copy = await exercisesRepo.duplicate(ex.id); if (copy) { toast(t.ui.done.exerciseCopied); navigate(`/library/${copy.id}/edit`); } }}
            className="min-h-12 rounded-xl bg-surface-2 font-semibold"
          >⧉ {t.detail.duplicate}</button>
          {ex.isCustom && <button onClick={() => setConfirmDelete(true)} className="min-h-12 rounded-xl bg-surface-2 font-semibold text-danger">{t.detail.delete}</button>}
        </div>

        {explainer?.summary && <p className="mt-6 text-[17px] leading-snug">{explainer.summary}</p>}
        <button onClick={() => openExplainer(ex.id)} className="mt-4 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface px-4 text-left text-[17px] font-semibold">
          <span aria-hidden className="flex size-8 items-center justify-center rounded-full border-2 border-accent font-serif italic text-accent">i</span>
          {t.explainer.howTo}
          <span className="ml-auto text-muted" aria-hidden>›</span>
        </button>
        <MyProgress exerciseId={ex.id} name={ex.name} />
        <h2 className="mt-6 mb-2 text-lg font-semibold">{t.detail.cues}</h2>
        <ul className="space-y-2 text-[17px]">
          {(explainer?.cues ?? ex.formCues).map((s, i) => <li key={i} className="before:mr-2 before:text-done before:content-['✓']">{s}</li>)}
        </ul>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t.detail.deleteTitle(ex.name)}
          body={t.detail.deleteBody}
          confirmLabel={t.detail.delete}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => { await exercisesRepo.remove(ex.id); toast(t.ui.done.exerciseDeleted(ex.name)); navigate('/library', { replace: true }); }}
        />
      )}
      {addOpen && (
        <Sheet title={t.detail.addToCircuit} onClose={() => setAddOpen(false)}>
          {(circuits ?? []).length === 0 && <EmptyState icon="train" title={t.ui.empty.workouts} text={t.ui.empty.workoutsText} actions={[{ label: t.nav.train, to: '/workouts' }]} />}
          {(circuits ?? []).map((c) => (
            <SheetButton
              key={c.id}
              onClick={async () => {
                // Append to the last main block, creating one if the circuit has none.
                const blocks = [...c.blocks];
                let i = blocks.map((b) => b.kind).lastIndexOf('main');
                if (i < 0) {
                  blocks.splice(blocks.findIndex((b) => b.kind === 'cooldown') >>> 0, 0, createBlock('main'));
                  i = blocks.findIndex((b) => b.kind === 'main');
                }
                blocks[i] = { ...blocks[i], exercises: [...blocks[i].exercises, createCircuitExercise(ex, addOverrides(c))] };
                await circuitsRepo.save({ ...c, blocks });
                setAddOpen(false);
                setAddedTo(c.name);
              }}
            >
              {c.name}
            </SheetButton>
          ))}
        </Sheet>
      )}
    </div>
  );
}
