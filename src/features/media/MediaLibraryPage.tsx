import { EmptyState } from '../../ui/EmptyState';
import { ScrollRow } from '../../ui/ScrollRow';
import { toast } from '../../state/toastStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { exerciseMediaRepo, shippedFile, useAllVisuals, useExerciseVisuals } from '../../data/exerciseMedia';
import { useExercises, useSettings } from '../../data/hooks';
import { db } from '../../data/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_PICTURE_STYLE, realisticOnly, slugify, type ExerciseVisuals, type FileKind, type PictureStyle, type VisualKind } from '../../domain/media/exerciseMedia';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { ConfirmDialog, Sheet } from '../../ui/Sheet';
import { useCan } from '../../access/session';
import { ExerciseVisual } from './ExerciseVisual';
import { StylePicker } from './MediaPreferenceSettings';
import { BulkImportSheet } from './BulkImportSheet';
import { MEDIA_ACCEPT, MAX_VIDEO_MB, MediaFileError, processMediaFile } from './processMediaFile';

type Filter = keyof typeof t.media.filters;
const FILTERS: Record<PictureStyle, Filter[]> = {
  illustrated: ['all', 'missingAny', 'missingBoth', 'hasVideo', 'hasIllustration'],
  realistic: ['all', 'missingIllustration', 'missingVideo', 'hasPicture', 'hasVideo'],
};
const PAGE = 60;

function keep(f: Filter, v: ExerciseVisuals | undefined) {
  const hv = !!v?.video;
  const hi = !!v?.illustration;
  switch (f) {
    case 'missingAny': return !hv || !hi;
    case 'missingBoth': return !hv && !hi;
    case 'missingIllustration': return !hi;
    case 'missingVideo': return !hv;
    case 'hasVideo': return hv;
    case 'hasIllustration': case 'hasPicture': return hi;
    default: return true;
  }
}

/** Admin: see which exercises have illustrations and videos, add, replace and remove them, import in bulk. */
export function MediaLibraryPage() {
  const navigate = useNavigate();
  const settings = useSettings();
  const canMedia = useCan(['exercises.upload_media', 'media.upload_images', 'media.upload_videos']);
  const exercises = useExercises();
  const [picked, setPicked] = useState<PictureStyle>();
  /** The set you are looking at and importing into. Starts with the one the app shows. */
  const style = picked ?? settings?.pictureStyle ?? DEFAULT_PICTURE_STYLE;
  const realistic = style === 'realistic';
  const all = useAllVisuals(style);
  const visuals = useMemo(() => (realistic && all ? new Map([...all].map(([id, v]) => [id, realisticOnly(v)])) : all), [all, realistic]);
  const [chosenFilter, setFilter] = useState<Filter>();
  const filter = chosenFilter && FILTERS[style].includes(chosenFilter) ? chosenFilter : realistic ? 'missingIllustration' : 'missingAny';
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
  useEffect(() => setLimit(PAGE), [filter, q, style]);

  if (settings && !canMedia) {
    return <div className="p-6"><h1 className="mb-2 text-2xl font-bold">{t.media.libraryTitle}</h1><p>{t.admin.modeHelp}</p><button onClick={() => navigate('/settings')} className="mt-3 min-h-12 text-lg text-accent">‹ {t.detail.back}</button></div>;
  }
  const openEx = live.find((e) => e.id === open);

  return (
    <div className="h-full overflow-y-auto pb-10">
      <header className="pt-safe sticky top-0 z-10 bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={() => navigate(-1)} className="min-h-12 px-3 text-lg text-accent">‹ {t.detail.back}</button>
        <h1 className="px-3 text-2xl font-bold">{t.media.libraryTitle}</h1>
        <p className="px-3 text-sm text-muted">{realistic ? t.media.countsRealistic(counts.i, counts.v, live.length) : t.media.counts(counts.v, counts.i, counts.none)}</p>
        <div className="mt-2 px-3"><StylePicker compact label={t.media.styleTitle} value={style} onChange={setPicked} /></div>
        <div className="mt-2 px-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.media.search} aria-label={t.media.search} type="search"
            className="h-12 w-full rounded-xl border border-line bg-surface px-3 placeholder:text-muted" />
        </div>
        <ScrollRow className="mt-1" inner="px-3" label={t.library.filters}>
          {FILTERS[style].map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${filter === f ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{t.media.filters[f]}</button>
          ))}
        </ScrollRow>
      </header>

      <div className="space-y-2 px-4 pt-2">
        <p className="text-sm text-muted">{realistic ? t.media.libraryHelpRealistic : t.media.libraryHelp}</p>
        <button onClick={() => bulkRef.current?.click()} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent">⇪ {realistic ? t.media.bulkImportRealistic : t.media.bulkImport}</button>
        <p className="rounded-xl bg-surface px-3 py-2 text-sm font-semibold">{t.media.onDevice}</p>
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

      {openEx && <ExerciseMediaSheet exercise={openEx} style={style} onClose={() => setOpen(undefined)} />}
      {bulk && <BulkImportSheet files={bulk} style={style} exercises={live} visuals={visuals} onClose={() => setBulk(undefined)} />}
    </div>
  );
}

function Badge({ on, label }: { on: boolean; label: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${on ? 'bg-done text-on-done' : 'bg-surface-2 text-muted'}`} aria-label={on ? t.media.has(label) : t.media.missing(label)}>{on ? '✓' : '–'} {label}</span>;
}

/** One exercise: preview, upload / replace / remove each kind, and its default presentation. */
function ExerciseMediaSheet({ exercise, style, onClose }: { exercise: Exercise; style: PictureStyle; onClose: () => void }) {
  const all = useExerciseVisuals(exercise.id, style);
  const visuals = style === 'realistic' ? realisticOnly(all) : all;
  const link = useLiveQuery(() => db.exerciseMedia.get(exercise.id), [exercise.id]);
  const hidden = style === 'realistic' ? link?.hiddenRealistic : link?.hiddenBuiltin;
  return (
    <Sheet title={exercise.name} onClose={onClose}>
      <p className="mb-3 text-sm text-muted">{t.media.style[style]}{style === 'realistic' && <> · <span className="break-all select-text">{t.media.fileNames(exercise.id.replace(/^ex_/, ''))}</span></>}</p>
      {(['video', 'illustration'] as const).map((k) => <KindEditor key={style + k} exercise={exercise} kind={k} style={style} visuals={visuals} hidden={!!hidden?.includes(k)} />)}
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

function KindEditor({ exercise, kind, style, visuals, hidden }: { exercise: Exercise; kind: FileKind; style: PictureStyle; visuals: ExerciseVisuals | undefined; hidden: boolean }) {
  const ref = visuals?.[kind];
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ file: File; url: string }>();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.url); }, [pending]);
  const source = ref ? (ref.src.kind === 'builtin' ? t.media.builtin : t.media.uploaded) : hidden ? t.media.hidden : t.media.none;
  const hasBuiltin = !!shippedFile(exercise.id, kind, style);

  const previewBox = style === 'realistic' ? 'max-h-[50dvh]' : 'aspect-video bg-white';
  const [ask, setAsk] = useState(false);
  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    setMsg('');
    try {
      const media = await processMediaFile(pending.file, kind, style);
      await exerciseMediaRepo.assign(exercise.id, kind, media, style);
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
            ? <video src={pending.url} muted loop playsInline autoPlay className={`${previewBox} w-full rounded-xl object-contain`} />
            : <img src={pending.url} alt="" className={`${previewBox} w-full rounded-xl object-contain`} />}
          <p className="mt-1 truncate text-sm text-muted">{pending.file.name}{ref ? ` · ${t.media.replacesExisting}` : ''}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => setPending(undefined)} className="min-h-12 rounded-xl bg-surface font-semibold">{t.media.cancel}</button>
            <button disabled={busy} onClick={confirm} className="min-h-12 rounded-xl bg-done font-semibold text-on-done disabled:opacity-50">{busy ? '…' : t.media.confirm(1)}</button>
          </div>
        </div>
      ) : (
        <>
          {ref && <div className="mt-2"><ExerciseVisual exercise={exercise} kind={kind} pictureStyle={style} className="aspect-[var(--media-ratio,16/9)] max-h-[50dvh] w-full bg-white rounded-xl" /></div>}
          <div className="mt-2 flex gap-2">
            <button onClick={() => fileRef.current?.click()} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold">{ref ? t.media.replace : t.media.upload(t.media.kindShort[kind])}</button>
            {ref && <button onClick={() => setAsk(true)} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold text-danger">{t.media.remove}</button>}
            {!ref && hidden && hasBuiltin && <button onClick={() => exerciseMediaRepo.restoreBuiltin(exercise.id, kind, style)} className="min-h-12 flex-1 rounded-xl bg-surface font-semibold">{t.media.restore}</button>}
          </div>
        </>
      )}
      <input ref={fileRef} type="file" accept={MEDIA_ACCEPT[kind]} className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setPending({ file: f, url: URL.createObjectURL(f) }); }} />
      {ask && <ConfirmDialog title={t.ui.removeMediaTitle(t.media.kindShort[kind], exercise.name)} body={t.ui.removeMediaBody} confirmLabel={t.media.remove} onCancel={() => setAsk(false)}
        onConfirm={async () => { setAsk(false); await exerciseMediaRepo.remove(exercise.id, kind, style); toast(t.ui.done.mediaRemoved); }} />}
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </section>
  );
}
