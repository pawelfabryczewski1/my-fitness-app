import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExerciseAnimation } from '../../animation/ExerciseAnimation';
import { useCircuits, useEquipment, useExercise } from '../../data/hooks';
import { circuitsRepo, exercisesRepo } from '../../data/repositories';
import { addOverrides, createBlock, createCircuitExercise } from '../../domain/circuit/factory';
import { ConfirmDialog, Sheet, SheetButton } from '../../ui/Sheet';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { uploadedAssetId } from '../../domain/exercise/custom';
import { useLibraryStore } from '../../state/libraryStore';
import { Tag } from '../../ui/Chip';
import { muscleLabel } from '../../ui/labels';
import { t } from '../../i18n/en';
import { InfoButton } from '../explainer/InfoButton';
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
  const license = useLiveQuery(async () => (assetId ? (await db.media.get(assetId))?.license : undefined), [assetId]);

  useEffect(() => {
    if (id) markViewed(id);
  }, [id, markViewed]);

  const back = () => (history.length > 1 ? navigate(-1) : navigate('/library'));

  if (ex === undefined && id) {
    return <div className="p-6 text-muted">…</div>;
  }
  if (!ex || ex.deletedAt) return <div className="p-6">{t.detail.notFound} <button onClick={() => navigate('/library')} className="text-accent">{t.detail.back}</button></div>;

  const eqLabels = ex.equipmentKeys.map((k) => equipment?.find((e) => e.key === k)?.label ?? k);
  const dose = ex.defaultMode === 'time' ? t.detail.seconds(ex.defaultDurationSec ?? 30) : t.detail.reps(ex.defaultReps ?? 10);

  return (
    <div className="h-full overflow-y-auto pb-8">
      <header className="pt-safe sticky top-0 z-10 flex items-center justify-between bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={back} className="min-h-12 min-w-12 px-3 text-lg text-accent">‹ {t.detail.back}</button>
        <button
          onClick={() => exercisesRepo.toggleFavorite(ex.id)}
          className={`min-h-12 rounded-full px-4 text-base font-semibold ${ex.isFavorite ? 'text-accent' : 'text-muted'}`}
          aria-pressed={ex.isFavorite}
        >
          {ex.isFavorite ? `★ ${t.detail.unfavorite}` : `☆ ${t.detail.favorite}`}
        </button>
      </header>

      <div className="mx-4 rounded-3xl bg-surface p-4">
        <button className="block w-full" onClick={() => setPaused((p) => !p)} aria-label={paused ? t.detail.play : t.detail.pause}>
          <ExerciseAnimation exercise={ex} paused={paused} speed={speed} className="mx-auto aspect-square w-full max-w-80" />
        </button>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button onClick={() => setPaused((p) => !p)} className="min-h-12 rounded-xl bg-surface-2 px-5 font-semibold">
            {paused ? `▶ ${t.detail.play}` : `❚❚ ${t.detail.pause}`}
          </button>
          <div className="flex gap-1">
            {SPEEDS.map((s) => (
              <button key={s} onClick={() => setSpeed(s)} className={`min-h-12 min-w-14 rounded-xl font-semibold ${speed === s ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>
                {s}x
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted">{license ? t.detail.uploadNote(t.editor.licenses[license.type]) : t.detail.rigNote}</p>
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
            onClick={async () => { const copy = await exercisesRepo.duplicate(ex.id); if (copy) navigate(`/library/${copy.id}/edit`); }}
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
          onConfirm={async () => { await exercisesRepo.remove(ex.id); navigate('/library', { replace: true }); }}
        />
      )}
      {addOpen && (
        <Sheet title={t.detail.addToCircuit} onClose={() => setAddOpen(false)}>
          {(circuits ?? []).length === 0 && <p className="pb-4 text-muted">{t.workouts.empty}</p>}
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
