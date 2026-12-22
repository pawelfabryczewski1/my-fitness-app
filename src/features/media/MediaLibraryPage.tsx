import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { toast } from '../../state/toastStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BUILTIN_EXERCISE_MEDIA } from '../../data/seed/exerciseMedia';
import { exerciseMediaRepo, useAllVisuals, useExerciseVisuals } from '../../data/exerciseMedia';
import { useExercises, useSettings } from '../../data/hooks';
import { db } from '../../data/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { slugify, type ExerciseVisuals, type VisualKind } from '../../domain/media/exerciseMedia';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { ConfirmDialog, Sheet } from '../../ui/Sheet';
import { useCan } from '../../access/session';
import { ExerciseVisual } from './ExerciseVisual';
import { BulkImportSheet } from './BulkImportSheet';
import { MEDIA_ACCEPT, MAX_VIDEO_MB, MediaFileError, processMediaFile } from './processMediaFile';

type Filter = keyof typeof t.media.filters;
const FILTERS: Filter[] = ['all', 'missingAny', 'missingBoth', 'hasVideo', 'hasIllustration'];
const PAGE = 60;

function keep(f: Filter, v: ExerciseVisuals | undefined) {
  const hv = !!v?.video;
  const hi = !!v?.illustration;
  switch (f) {
    case 'missingAny': return !hv || !hi;
    case 'missingBoth': return !hv && !hi;
    case 'hasVideo': return hv;
    case 'hasIllustration': return hi;
    default: return true;
  }
}

/** Admin: see which exercises have illustrations and videos, add, replace and remove them, import in bulk. */
export function MediaLibraryPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const canMedia = useCan(['exercises.upload_media', 'media.upload_images', 'media.upload_videos']);
  const exercises = useExercises();
  const visuals = useAllVisuals();
  const [filter, setFilter] = useState<Filter>('missingAny');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string>();
  const [bulk, setBulk] = useState<File[]>();
  const bulkRef = useRef<HTMLInputElement>(null);

  const live = useMemo(() => (exercises ?? []).filter((e) => !e.deletedAt).sort((a, b) => a.name.localeCompare(b.name)), [exercises]);
  const counts = useMemo(() => {
    let v = 0, i = 0, none = 0;
    for (const e of live) { const x = visuals?.get(e.id); if (x?.video) v++; if (x?.illustration) i++; if (!x?.video && !x?.illustration) none++; }
    return { v, i, none };
  }, [live, visuals]);
  const list = useMemo(() => {
    const s = slugify(q);
    return live.filter((e) => keep(filter, visuals?.get(e.id)) && (!s || slugify(e.name).includes(s) || e.aliases.some((a) => slugify(a).includes(s))));
  }, [live, visuals, filter, q]);
  useEffect(() => setLimit(PAGE), [filter, q]);

  if (settings && !canMedia) {
    return <div className="p-6"><h1 className="mb-2 text-2xl font-bold">{t.media.libraryTitle}</h1><p>{t.admin.modeHelp}</p><button onClick={() => navigate('/settings')} className="mt-3 min-h-12 text-lg text-accent">‹ {t.detail.back}</button></div>;
  }
  const openEx = live.find((e) => e.id === open);

  return (
    <div className="h-full overflow-y-auto pb-10">
      <header className="pt-safe sticky top-0 z-10 bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={() => navigate(-1)} className="min-h-12 px-3 text-lg text-accent">‹ {t.detail.back}</button>
        <h1 className="px-3 text-2xl font-bold">{t.media.libraryTitle}</h1>
        <p className="px-3 text-sm text-muted">{t.media.counts(counts.v, counts.i, counts.none)}</p>
        <div className="mt-2 px-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.media.search} aria-label={t.media.search} type="search"
            className="h-12 w-full rounded-xl border border-line bg-surface px-3 placeholder:text-muted" />
        </div>
        <ScrollRow className="mt-1" inner="px-3" label={t.library.filters}>
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${filter === f ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.media.filters[f]}</button>
          ))}
        </ScrollRow>
      </header>

      <div className="space-y-2 px-4 pt-2">
        <p className="text-sm text-muted">{t.media.libraryHelp}</p>
        <button onClick={() => bulkRef.current?.click()} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">⇪ {t.media.bulkImport}</button>
        <p className="text-sm text-muted">{t.media.bulkHelp}</p>
        <input ref={bulkRef} type="file" multiple accept={`${MEDIA_ACCEPT.illustration},${MEDIA_ACCEPT.video}`} className="hidden"
          onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; if (files.length) setBulk(files); }} />
      </div>

      {exercises && list.length === 0 && <EmptyState icon="search" title={q.trim() ? t.ui.empty.exercises(q.trim()) : t.ui.empty.exercisesFiltered} text={t.ui.empty.exercisesText} actions={[{ label: t.ui.empty.allExercises, onClick: () => { setQ(''); setFilter('all'); } }]} />}
      <ul className="mt-3 px-4">
        {list.slice(0, limit).map((e) => {
          const v = visuals?.get(e.id);
          return (
            <li key={e.id}>
              <button onClick={() => setOpen(e.id)} className="flex min-h-14 w-full items-center gap-3 border-b border-line text-left">
                <span className="flex-1 truncate text-[17px]">{e.name}</span>
                <Badge on={!!v?.video} label={t.media.kindShort.video} />
                <Badge on={!!v?.illustration} label={t.media.kindShort.illustration} />
                <span aria-hidden className="text-muted">›</span>
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > limit && <button onClick={() => setLimit((l) => l + PAGE)} className="mx-4 mt-3 min-h-12 w-[calc(100%-2rem)] rounded-xl bg-surface-2 font-semibold">+ {list.length - limit}</button>}
      <p className="px-4 pt-6 text-sm text-muted">{t.media.shipHelp}</p>

      {openEx && <ExerciseMediaSheet exercise={openEx} onClose={() => setOpen(undefined)} />}
      {bulk && <BulkImportSheet files={bulk} exercises={live} visuals={visuals} onClose={() => setBulk(undefined)} />}
    </div>
  );
}

function Badge({ on, label }: { on: boolean; label: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-done text-on-done' : 'bg-surface-2 text-muted'}`} aria-label={on ? t.media.has(label) : t.media.missing(label)}>{on ? '✓' : '–'} {label}</span>;
}

/** One exercise: preview, upload / replace / remove each kind, and its default presentation. */
function ExerciseMediaSheet({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const visuals = useExerciseVisuals(exercise.id);
  const link = useLiveQuery(() => db.exerciseMedia.get(exercise.id), [exercise.id]);
  return (
    <Sheet title={exercise.name} onClose={onClose}>
      {(['video', 'illustration'] as const).map((k) => <KindEditor key={k} exercise={exercise} kind={k} visuals={visuals} hidden={!!link?.hiddenBuiltin?.includes(k)} />)}
      <label className="mb-4 block">
        <span className="text-[15px] font-semibold">{t.media.preferred}</span>
        <select value={link?.preferred ?? ''} onChange={(e) => exerciseMediaRepo.setPreferred(exercise.id, (e.target.value || undefined) as VisualKind | undefined)}
          className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3">
          <option value="">{t.media.preferredNone}</option>
          {(['video', 'illustration', 'animation'] as const).map((k) => <option key={k} value={k}>{t.media.kind[k]}</option>)}
        </select>
      </label>
    </Sheet>
  );
}

function KindEditor({ exercise, kind, visuals, hidden }: { exercise: Exercise; kind: 'video' | 'illustration'; visuals: ExerciseVisuals | undefined; hidden: boolean }) {
  const ref = visuals?.[kind];
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: File; url: string }>();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.url); }, [pending]);
  const source = ref ? (ref.src.kind === 'builtin' ? t.media.builtin : t.media.uploaded) : hidden ? t.media.hidden : t.media.none;
  const hasBuiltin = !!BUILTIN_EXERCISE_MEDIA[exercise.id]?.[kind];

  const [ask, setAsk] = useState(false);
  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    setMsg('');
    try {
      const media = await processMediaFile(pending.file, kind);
      await exerciseMediaRepo.assign(exercise.id, kind, media);
      setMsg(media.durationMs && media.durationMs > 10_000 ? t.media.longVideo(Math.round(media.durationMs / 1000)) : t.media.saved);
      setPending(undefined);
    } catch (e) {
      setMsg(e instanceof MediaFileError && e.message === 'tooBig' ? t.media.tooBig(MAX_VIDEO_MB) : t.media.failedFile);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-4 rounded-2xl bg-surface-2 p-3">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">{t.media.kind[kind]}</h3>
        <span className="text-sm text-muted">{source}</span>
      </div>
      {pending ? (
        <div className="mt-2">
          {kind === 'video'
            ? <video src={pending.url} muted loop playsInline autoPlay className="aspect-video w-full rounded-xl bg-white object-contain" />
            : <img src={pending.url} alt="" className="aspect-video w-full rounded-xl bg-white object-contain" />}
          <p className="mt-1 truncate text-sm text-muted">{pending.file.name}{ref ? ` · ${t.media.replacesExisting}` : ''}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => setPending(undefined)} className="min-h-12 rounded-xl bg-surface font-semibold">{t.media.cancel}</button>
            <button disabled={busy} onClick={confirm} className="min-h-12 rounded-xl bg-done font-semibold text-on-done disabled:opacity-50">{busy ? '…' : t.media.confirm(1)}</button>
          </div>
        </div>
      ) : (
        <>
          {ref && <div className="mt-2"><ExerciseVisual exercise={exercise} kind={kind} className="aspect-video w-full bg-white rounded-xl" /></div>}
          <div className="mt-2 flex gap-2">
            <button onClick={() => fileRef.current?.click()} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold">{ref ? t.media.replace : t.media.upload(t.media.kindShort[kind])}</button>
            {ref && <button onClick={() => setAsk(true)} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold text-danger">{t.media.remove}</button>}
            {!ref && hidden && hasBuiltin && <button onClick={() => exerciseMediaRepo.restoreBuiltin(exercise.id, kind)} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold">{t.media.restore}</button>}
          </div>
        </>
      )}
      <input ref={fileRef} type="file" accept={MEDIA_ACCEPT[kind]} className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setPending({ file: f, url: URL.createObjectURL(f) }); }} />
      {ask && <ConfirmDialog title={t.ui.removeMediaTitle(t.media.kindShort[kind], exercise.name)} body={t.ui.removeMediaBody} confirmLabel={t.media.remove} onCancel={() => setAsk(false)}
        onConfirm={async () => { setAsk(false); await exerciseMediaRepo.remove(exercise.id, kind); toast(t.ui.done.mediaRemoved); }} />}
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </section>
  );
}
