import { categoryValue } from '../../domain/categories';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExerciseAnimation } from '../../animation/ExerciseAnimation';
import { EXERCISE_RIG } from '../../animation/rig/exerciseClips';
import { db } from '../../data/db';
import { useCategories, useEquipment, useExercises } from '../../data/hooks';
import { exercisesRepo } from '../../data/repositories';
import { MAX_UPLOAD_BYTES, blankExercise, lines, rigAnimationId, uploadKind, uploadedAssetId, validateExercise, withRig } from '../../domain/exercise/custom';
import type { AssetLicense, Difficulty, Exercise, MuscleKey } from '../../domain/types';
import { Chip } from '../../ui/Chip';
import { toast } from '../../state/toastStore';
import { t } from '../../i18n/en';
import { syncFromLegacy } from '../../domain/explainer/explainer';
import { Loading } from '../../ui/Loading';

const LICENSES: AssetLicense['type'][] = ['own-upload', 'CC0', 'CC-BY', 'CC-BY-SA', 'other'];

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Field({ label, children, help }: { label: string; children: React.ReactNode; help?: string }) {
  // Names the controls inside, which have no label of their own.
  const id = useId();
  return (
    <section className="mt-6" role="group" aria-labelledby={id}>
      <h2 id={id} className="mb-2 text-[15px] font-semibold uppercase tracking-wide text-muted">{label}</h2>
      {help && <p className="-mt-1 mb-2 text-sm text-muted">{help}</p>}
      {children}
    </section>
  );
}

const input = 'h-12 w-full rounded-xl border border-line bg-surface px-3 text-[17px] outline-none focus:border-accent';
const area = 'w-full rounded-xl border border-line bg-surface p-3 text-[17px] leading-snug outline-none focus:border-accent';

/** Create (`/library/new`) or edit (`/library/:id/edit`) a custom exercise. */
export function ExerciseEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const categories = useCategories();
  const equipment = useEquipment();
  const all = useExercises();
  const [ex, setEx] = useState<Exercise | null>(id ? null : blankExercise());
  const [text, setText] = useState({ aliases: '', instructions: '', cues: '', mistakes: '' });
  const [pending, setPending] = useState<{ blob: Blob; url: string } | null>(null);
  const [removeUpload, setRemoveUpload] = useState(false);
  const [license, setLicense] = useState<AssetLicense>({ type: 'own-upload' });
  const [errors, setErrors] = useState<string[]>([]);
  const [fileError, setFileError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    db.exercises.get(id).then(async (found) => {
      if (!found || !found.isCustom) return navigate('/library', { replace: true });
      setEx(found);
      setText({ aliases: found.aliases.join(', '), instructions: found.instructions.join('\n'), cues: found.formCues.join('\n'), mistakes: found.commonMistakes.join('\n') });
      const assetId = uploadedAssetId(found);
      if (assetId) { const a = await db.media.get(assetId); if (a) setLicense(a.license); }
    });
  }, [id, navigate]);

  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.url); }, [pending]);

  const rigChoices = useMemo(
    () => (all ?? []).filter((e) => !e.isCustom && EXERCISE_RIG[e.id.replace(/^ex_/, '')]).map((e) => ({ slug: e.id.replace(/^ex_/, ''), name: e.name })).sort((a, b) => a.name.localeCompare(b.name)),
    [all],
  );

  if (!ex) return <Loading />;
  const set = (patch: Partial<Exercise>) => setEx({ ...ex, ...patch });
  const regions = (categories ?? []).filter((c) => c.group === 'bodyRegion');
  const types = (categories ?? []).filter((c) => c.group === 'type');
  const muscles = (categories ?? []).filter((c) => c.group === 'muscle').map((c) => ({ ...c, v: categoryValue(c) }));
  const hasUpload = !removeUpload && (pending || uploadedAssetId(ex));
  const previewEx = removeUpload || pending ? { ...ex, media: ex.media.filter((m) => m.kind === 'rig') } : ex;

  const onFile = (f: File | undefined) => {
    setFileError('');
    if (!f) return;
    if (!uploadKind(f.type)) return setFileError(t.editor.wrongType);
    if (f.size > MAX_UPLOAD_BYTES) return setFileError(t.editor.tooBig);
    setPending({ blob: f, url: URL.createObjectURL(f) });
    setRemoveUpload(false);
  };

  const save = async () => {
    let next: Exercise = {
      ...ex,
      aliases: text.aliases.split(',').map((s) => s.trim()).filter(Boolean),
      instructions: lines(text.instructions),
      formCues: lines(text.cues),
      commonMistakes: lines(text.mistakes),
    };
    next = { ...next, explainer: syncFromLegacy(next) };
    const errs = validateExercise(next);
    setErrors(errs);
    if (errs.length) { page.current?.scrollTo({ top: 0 }); return; }
    if (removeUpload) next = await exercisesRepo.detachMedia(next);
    if (pending) next = await exercisesRepo.attachMedia(next, pending.blob, license);
    else if (uploadedAssetId(next)) await db.media.update(uploadedAssetId(next)!, { license, updatedAt: Date.now() });
    await exercisesRepo.saveCustom(next);
    toast(t.ui.done.exerciseSaved(next.name));
    navigate(`/library/${next.id}`, { replace: true });
  };

  return (
    <div ref={page} className="h-full overflow-y-auto pb-28">
      <header className="pt-safe sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={() => navigate(-1)} className="min-h-12 px-3 text-lg text-muted">{t.editor.cancel}</button>
        <h1 className="text-lg font-bold">{id ? t.editor.editTitle : t.editor.newTitle}</h1>
        <button onClick={save} className="min-h-12 rounded-xl bg-accent px-5 font-bold text-on-accent">{t.editor.save}</button>
      </header>

      <div className="px-4">
        {errors.length > 0 && (
          <ul className="mt-4 rounded-xl border border-danger/50 bg-danger/10 p-3 text-danger" role="alert">
            {errors.map((e) => <li key={e}>{t.editor.missing[e]}</li>)}
          </ul>
        )}

        <Field label={t.editor.name}>
          <input aria-label={t.editor.name} className={input} value={ex.name} onChange={(e) => set({ name: e.target.value })} placeholder={t.editor.namePlaceholder} />
        </Field>
        <Field label={t.editor.aliases}>
          <input aria-label={t.editor.aliases} className={input} value={text.aliases} onChange={(e) => setText({ ...text, aliases: e.target.value })} />
        </Field>

        <Field label={t.editor.media} help={t.editor.mediaHelp}>
          <div className="rounded-2xl bg-surface p-3">
            <div className="mx-auto aspect-square w-full max-w-60">
              {pending ? (
                pending.blob.type.startsWith('video/')
                  ? <video src={pending.url} className="size-full rounded-xl object-contain" muted loop playsInline autoPlay />
                  : <img src={pending.url} alt="" className="size-full rounded-xl object-contain" />
              ) : <ExerciseAnimation exercise={previewEx} className="size-full" />}
            </div>
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{hasUpload ? t.editor.replaceFile : t.editor.chooseFile}</button>
              {hasUpload && <button type="button" onClick={() => { setPending(null); setRemoveUpload(true); }} className="min-h-12 rounded-xl bg-surface-2 font-semibold text-danger">{t.editor.removeFile}</button>}
            </div>
            {fileError && <p className="mt-2 text-danger" role="alert">{fileError}</p>}
            {hasUpload && (
              <div className="mt-3 space-y-2">
                <label className="block text-sm text-muted">{t.editor.license}
                  <select className={`${input} mt-1`} value={license.type} onChange={(e) => setLicense({ ...license, type: e.target.value as AssetLicense['type'] })}>
                    {LICENSES.map((l) => <option key={l} value={l}>{t.editor.licenses[l]}</option>)}
                  </select>
                </label>
                {license.type !== 'own-upload' && (
                  <>
                    <input aria-label={t.editor.author} className={input} placeholder={t.editor.author} value={license.author ?? ''} onChange={(e) => setLicense({ ...license, author: e.target.value })} />
                    <input aria-label={t.editor.sourceUrl} className={input} placeholder={t.editor.sourceUrl} value={license.sourceUrl ?? ''} onChange={(e) => setLicense({ ...license, sourceUrl: e.target.value })} inputMode="url" />
                  </>
                )}
              </div>
            )}
          </div>
        </Field>

        <Field label={t.editor.animation} help={t.editor.animationHelp}>
          <select aria-label={t.editor.animation} className={input} value={rigAnimationId(ex) ?? ''} onChange={(e) => setEx(withRig(ex, e.target.value || undefined))}>
            <option value="">{t.editor.noAnimation}</option>
            {rigChoices.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>

        <p className="mt-6 text-sm text-muted">{t.editor.listsHint} <Link to="/settings" className="inline-flex min-h-11 items-center px-1 font-semibold text-accent">{t.tabs.settings}</Link></p>
        <Field label={t.editor.bodyRegion}>
          <div className="flex flex-wrap gap-2">{regions.map((c) => <Chip key={c.key} active={ex.categoryKeys.includes(c.key)} onClick={() => set({ categoryKeys: toggle(ex.categoryKeys, c.key) })}>{c.label}</Chip>)}</div>
        </Field>
        <Field label={t.editor.type}>
          <div className="flex flex-wrap gap-2">{types.map((c) => <Chip key={c.key} active={ex.categoryKeys.includes(c.key)} onClick={() => set({ categoryKeys: toggle(ex.categoryKeys, c.key) })}>{c.label}</Chip>)}</div>
        </Field>
        <Field label={t.editor.primary}>
          <div className="flex flex-wrap gap-2">{muscles.map((c) => <Chip key={c.key} active={ex.primaryMuscles.includes(c.v)} onClick={() => set({ primaryMuscles: toggle<MuscleKey>(ex.primaryMuscles, c.v), secondaryMuscles: ex.secondaryMuscles.filter((x) => x !== c.v) })}>{c.label}</Chip>)}</div>
        </Field>
        <Field label={t.editor.secondary}>
          <div className="flex flex-wrap gap-2">{muscles.filter((c) => !ex.primaryMuscles.includes(c.v)).map((c) => <Chip key={c.key} active={ex.secondaryMuscles.includes(c.v)} onClick={() => set({ secondaryMuscles: toggle<MuscleKey>(ex.secondaryMuscles, c.v) })}>{c.label}</Chip>)}</div>
        </Field>
        <Field label={t.editor.equipment}>
          <div className="flex flex-wrap gap-2">{(equipment ?? []).map((e) => <Chip key={e.key} active={ex.equipmentKeys.includes(e.key)} onClick={() => set({ equipmentKeys: toggle(ex.equipmentKeys, e.key) })}>{e.label}</Chip>)}</div>
        </Field>
        <Field label={t.editor.difficulty}>
          <div className="flex flex-wrap gap-2">{(['beginner', 'intermediate', 'advanced'] as Difficulty[]).map((d) => <Chip key={d} active={ex.difficulty === d} onClick={() => set({ difficulty: d })}>{t.difficulty[d]}</Chip>)}</div>
        </Field>
        <Field label={t.editor.defaultDose}>
          <div className="flex flex-wrap items-center gap-2">
            <Chip active={ex.defaultMode === 'time'} onClick={() => set({ defaultMode: 'time' })}>{t.editor.time}</Chip>
            <Chip active={ex.defaultMode === 'reps'} onClick={() => set({ defaultMode: 'reps' })}>{t.editor.reps}</Chip>
            <input
              type="number" inputMode="numeric" min={1} className={`${input} w-24 text-center`}
              value={(ex.defaultMode === 'time' ? ex.defaultDurationSec : ex.defaultReps) ?? ''}
              onChange={(e) => { const v = Number(e.target.value) || undefined; set(ex.defaultMode === 'time' ? { defaultDurationSec: v } : { defaultReps: v }); }}
              aria-label={ex.defaultMode === 'time' ? t.editor.seconds : t.editor.repsUnit}
            />
            <span className="text-muted">{ex.defaultMode === 'time' ? t.editor.seconds : t.editor.repsUnit}</span>
          </div>
          <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
            <span className="text-[17px]">{t.editor.unilateral}</span>
            <input type="checkbox" checked={ex.isUnilateral} onChange={(e) => set({ isUnilateral: e.target.checked })} className="size-7 accent-[var(--color-accent)]" />
          </label>
        </Field>
        <Field label={t.editor.instructions}>
          <textarea rows={4} aria-label={t.editor.instructions} className={area} value={text.instructions} onChange={(e) => setText({ ...text, instructions: e.target.value })} />
        </Field>
        <Field label={t.editor.cues}>
          <textarea rows={3} aria-label={t.editor.cues} className={area} value={text.cues} onChange={(e) => setText({ ...text, cues: e.target.value })} />
        </Field>
        <Field label={t.editor.mistakes}>
          <textarea rows={3} aria-label={t.editor.mistakes} className={area} value={text.mistakes} onChange={(e) => setText({ ...text, mistakes: e.target.value })} />
        </Field>
        <button onClick={save} className="mt-8 min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">{t.editor.save}</button>
      </div>
    </div>
  );
}
