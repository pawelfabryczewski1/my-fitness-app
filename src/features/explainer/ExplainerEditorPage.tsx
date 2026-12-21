import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { currentExplainer, explainersRepo, useExplainerEdit } from '../../data/explainers';
import { db } from '../../data/db';
import { useExercise, useExercises, useSettings } from '../../data/hooks';
import { DEFAULT_CAPTIONS, MAX_VIDEOS, diagramFrames, formatTimestamp, normaliseVideos, parseTimestamp, parseYouTube, validateExplainer } from '../../domain/explainer/explainer';
import { newMediaAsset } from '../../domain/exercise/custom';
import type { DiagramFrame, Exercise, ExerciseExplainer, ExplainerVideo } from '../../domain/types';
import { t } from '../../i18n/en';
import { ConfirmDialog } from '../../ui/Sheet';
import { useCan } from '../../access/session';
import { useOnline } from '../../ui/useOnline';
import { FramePicture, GuideSection, StepsSection, Thumb, VideoSection } from './sections';

const field = 'w-full rounded-xl border border-line bg-bg px-3 py-2.5 placeholder:text-muted';
const label = 'mb-1 block text-sm font-semibold text-muted';
const toLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const MAX_PICTURE_BYTES = 8 * 1024 * 1024;

interface VideoDraft { url: string; title: string; channel: string; start: string; end: string; isRecommended: boolean }

const toDraft = (v: ExplainerVideo): VideoDraft => ({ url: v.url, title: v.title, channel: v.channel, start: formatTimestamp(v.startSec), end: formatTimestamp(v.endSec), isRecommended: v.isRecommended });

function fromDraft(d: VideoDraft): ExplainerVideo | null {
  const yt = parseYouTube(d.url);
  if (!yt) return null;
  return { youtubeId: yt.youtubeId, url: d.url.trim(), title: d.title.trim() || 'YouTube video', channel: d.channel.trim(), startSec: parseTimestamp(d.start) ?? yt.startSec, endSec: parseTimestamp(d.end), isRecommended: d.isRecommended };
}

/**
 * Explainer editor. mode "admin": built-in exercises (Settings → Admin mode), saved as an edit
 * over the built-in version. mode "mine": your own exercises, saved on the exercise.
 */
export function ExplainerEditorPage({ mode }: { mode: 'admin' | 'mine' }) {
  const { id } = useParams();
  const ex = useExercise(id);
  const settings = useSettings();
  const navigate = useNavigate();
  const canEditBuiltIn = useCan('exercises.edit');
  const allowed = ex && (mode === 'mine' ? ex.isCustom : !ex.isCustom && canEditBuiltIn);
  const [draft, setDraft] = useState<ExerciseExplainer | null>(null);

  useEffect(() => {
    if (ex && !draft) void currentExplainer(ex).then(setDraft);
  }, [ex, draft]);

  if (ex === undefined || settings === undefined || (allowed && !draft)) return <div className="p-6 text-muted">…</div>;
  if (!ex || !allowed || !draft) {
    return <div className="p-6">{t.detail.notFound} <button onClick={() => navigate('/library')} className="text-accent">{t.detail.back}</button></div>;
  }
  return <Editor ex={ex} mode={mode} initial={draft} />;
}

function Editor({ ex, mode, initial }: { ex: Exercise; mode: 'admin' | 'mine'; initial: ExerciseExplainer }) {
  const navigate = useNavigate();
  const edit = useExplainerEdit(mode === 'admin' ? ex.id : undefined);
  const [e, setE] = useState<ExerciseExplainer>(initial);
  const [text, setText] = useState({ steps: initial.steps.join('\n'), cues: initial.cues.join('\n') });
  const [videos, setVideos] = useState<VideoDraft[]>(initial.videos.map(toDraft));
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewTab, setPreviewTab] = useState<'guide' | 'steps' | 'video'>('guide');

  const built: ExerciseExplainer = useMemo(() => ({
    ...e,
    steps: toLines(text.steps),
    cues: toLines(text.cues),
    mistakes: e.mistakes.filter((m) => m.mistake.trim()),
    videos: normaliseVideos(videos.map(fromDraft).filter((v): v is ExplainerVideo => !!v)),
  }), [e, text, videos]);
  const badLinks = videos.filter((v) => v.url.trim() && !parseYouTube(v.url)).length;
  const problems = validateExplainer(built);
  const set = (patch: Partial<ExerciseExplainer>) => { setE((x) => ({ ...x, ...patch })); setStatus(''); };

  const save = async () => {
    if (problems.length || badLinks) return;
    if (mode === 'admin') await explainersRepo.saveEdit(ex.id, built);
    else await explainersRepo.saveCustom(ex, built);
    setStatus(t.admin.saved);
  };

  const frames = e.diagramFrames ?? diagramFrames(e).map((f) => ({ ...f, caption: f.caption }));
  const setFrame = (i: number, patch: Partial<DiagramFrame>) => set({ diagramFrames: frames.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const upload = async (i: number, file: File | undefined) => {
    if (!file || !file.type.startsWith('image/') || file.size > MAX_PICTURE_BYTES) { setStatus(t.editor.tooBig); return; }
    const asset = newMediaAsset(file, { type: 'own-upload' });
    await db.media.add(asset);
    setFrame(i, { source: { kind: 'upload', assetId: asset.id } });
  };

  return (
    <div className="h-full overflow-y-auto pb-10">
      <header className="pt-safe sticky top-0 z-10 flex items-center gap-2 bg-bg/95 px-2 pb-2 backdrop-blur">
        <button onClick={() => (history.length > 1 ? navigate(-1) : navigate(`/library/${ex.id}`))} className="min-h-12 px-3 text-lg text-accent">‹ {t.detail.back}</button>
        <span className="flex-1" />
        {status && <span role="status" className="text-sm text-done">✓ {status}</span>}
        <button onClick={save} disabled={problems.length > 0 || badLinks > 0} className="min-h-12 rounded-xl bg-accent px-5 font-bold text-on-accent disabled:opacity-40">{t.admin.save}</button>
      </header>

      <div className="mx-auto flex max-w-6xl flex-wrap gap-6 px-4">
        <div className="min-w-0 flex-[999_1_520px] space-y-5">
          <div>
            <h1 className="font-display text-2xl">{t.admin.editorTitle(ex.name)}</h1>
            {mode === 'admin' && (
              <p className="text-sm text-muted">
                {edit?.explainer ? t.admin.lastEdited('Admin', new Date(edit.explainer.updatedAt).toLocaleDateString()) : t.admin.builtInVersion}
                {edit?.explainer && <button onClick={() => setConfirmReset(true)} className="ml-2 text-danger underline">{t.admin.reset}</button>}
              </p>
            )}
          </div>

          <label className="block"><span className={label}>{t.admin.summary}</span>
            <textarea rows={3} className={field} value={e.summary ?? ''} onChange={(x) => set({ summary: x.target.value || undefined })} /></label>
          <label className="block"><span className={label}>{t.admin.steps}</span>
            <textarea rows={5} className={field} value={text.steps} onChange={(x) => { setText({ ...text, steps: x.target.value }); setStatus(''); }} /></label>
          <label className="block"><span className={label}>{t.admin.cues}</span>
            <textarea rows={3} className={field} value={text.cues} onChange={(x) => { setText({ ...text, cues: x.target.value }); setStatus(''); }} /></label>

          <fieldset className="space-y-2">
            <legend className={label}>{t.admin.mistakes}</legend>
            {e.mistakes.map((m, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input aria-label={`${t.admin.mistake} ${i + 1}`} placeholder={t.admin.mistake} className={field} value={m.mistake}
                  onChange={(x) => set({ mistakes: e.mistakes.map((y, j) => (j === i ? { ...y, mistake: x.target.value } : y)) })} />
                <input aria-label={`${t.admin.fix} ${i + 1}`} placeholder={t.admin.fix} className={field} value={m.fix}
                  onChange={(x) => set({ mistakes: e.mistakes.map((y, j) => (j === i ? { ...y, fix: x.target.value } : y)) })} />
                <button onClick={() => set({ mistakes: e.mistakes.filter((_, j) => j !== i) })} aria-label={t.admin.removeVideo} className="size-11 rounded-xl bg-surface-2 text-danger">✕</button>
              </div>
            ))}
            <button onClick={() => set({ mistakes: [...e.mistakes, { mistake: '', fix: '' }] })} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">+ {t.admin.addMistake}</button>
          </fieldset>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block"><span className={label}>{t.admin.breathing}</span>
              <input className={field} value={e.breathing ?? ''} onChange={(x) => set({ breathing: x.target.value || undefined })} /></label>
            <label className="block"><span className={label}>{t.admin.tempo}</span>
              <input className={field} value={e.tempo ?? ''} inputMode="numeric" onChange={(x) => set({ tempo: x.target.value || undefined })} /></label>
          </div>
          <label className="block"><span className={label}>{t.admin.safety}</span>
            <input className={field} value={e.safetyNote ?? ''} onChange={(x) => set({ safetyNote: x.target.value || undefined })} /></label>
          <label className="block"><span className={label}>{t.admin.objective}</span>
            <input className={field} value={e.objective ?? ''} onChange={(x) => set({ objective: x.target.value || undefined })} /></label>
          <label className="block"><span className={label}>{t.admin.startPosition}</span>
            <input className={field} value={e.startPosition ?? ''} onChange={(x) => set({ startPosition: x.target.value || undefined })} /></label>
          <fieldset>
            <legend className={label}>{t.admin.dosage}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(['sets', 'reps', 'rest'] as const).map((k) => (
                <input key={k} aria-label={t.explainer[k]} placeholder={t.explainer[k]} className={field} value={e.dosage?.[k] ?? ''}
                  onChange={(x) => {
                    const d = { sets: '', reps: '', rest: '', ...e.dosage, [k]: x.target.value };
                    set({ dosage: d.sets || d.reps || d.rest ? d : undefined });
                  }} />
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ExercisePick label={t.admin.easier} value={e.regressionId} exclude={ex.id} onChange={(regressionId) => set({ regressionId })} />
            <ExercisePick label={t.admin.harder} value={e.progressionId} exclude={ex.id} onChange={(progressionId) => set({ progressionId })} />
          </div>

          <fieldset className="space-y-2">
            <legend className={label}>{t.admin.diagram}</legend>
            <p className="text-sm text-muted">{t.admin.diagramHelp}</p>
            {frames.map((f, i) => (
              <div key={i} className="flex gap-3 rounded-2xl bg-surface p-2">
                <FramePicture ex={ex} frame={f} i={i} className="aspect-square w-24 shrink-0 rounded-xl bg-surface-2" />
                <div className="min-w-0 flex-1 space-y-2">
                  <input aria-label={`${t.admin.caption} ${i + 1}`} placeholder={DEFAULT_CAPTIONS[i]} className={field} value={f.caption}
                    onChange={(x) => setFrame(i, { caption: x.target.value })} />
                  <input aria-label={`${t.admin.alt} ${i + 1}`} placeholder={t.admin.alt} className={field} value={f.alt ?? ''}
                    onChange={(x) => setFrame(i, { alt: x.target.value || undefined })} />
                  <div className="flex flex-wrap gap-2">
                    <label className="flex min-h-11 cursor-pointer items-center rounded-xl bg-surface-2 px-3 text-sm font-semibold">
                      {t.admin.upload}
                      <input type="file" accept="image/*" className="hidden" onChange={(x) => { void upload(i, x.target.files?.[0]); x.target.value = ''; }} />
                    </label>
                    {f.source.kind === 'upload' && (
                      <button onClick={() => setFrame(i, { source: { kind: 'rig', pose: (['start', 'peak', 'end'] as const)[i] } })} className="min-h-11 rounded-xl bg-surface-2 px-3 text-sm font-semibold">{t.admin.useAnimation}</button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className={label}>{t.admin.videos}</legend>
            {videos.map((v, i) => (
              <VideoEditor key={i} v={v}
                onChange={(next) => { setVideos(videos.map((x, j) => (j === i ? next : next.isRecommended ? { ...x, isRecommended: false } : x))); setStatus(''); }}
                onRemove={() => setVideos(videos.filter((_, j) => j !== i))} />
            ))}
            {videos.length < MAX_VIDEOS
              ? <button onClick={() => setVideos([...videos, { url: '', title: '', channel: '', start: '', end: '', isRecommended: videos.length === 0 }])} className="min-h-11 rounded-xl bg-surface-2 px-4 font-semibold">+ {t.admin.addVideo}</button>
              : <p className="text-sm text-muted">{t.admin.maxVideos}</p>}
          </fieldset>

          {problems.length > 0 && <ul className="space-y-1 text-danger" role="alert">{problems.map((p, i) => <li key={i}>{p.message}</li>)}</ul>}
        </div>

        <aside aria-label={t.admin.preview} className="min-w-0 flex-[1_1_340px] self-start rounded-3xl bg-surface p-4 min-[900px]:sticky min-[900px]:top-20">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{t.admin.preview}</div>
          <h2 className="font-display text-2xl">{ex.name}</h2>
          <div className="my-3 grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
            {(['guide', 'steps', 'video'] as const).map((k) => (
              <button key={k} onClick={() => setPreviewTab(k)} aria-pressed={previewTab === k} className={`min-h-10 rounded-xl text-sm font-semibold ${previewTab === k ? 'bg-accent text-on-accent' : ''}`}>{t.explainer.tabs[k]}</button>
            ))}
          </div>
          {previewTab === 'guide' && <GuideSection ex={ex} e={built} onOpen={() => undefined} />}
          {previewTab === 'steps' && <StepsSection ex={ex} e={built} />}
          {previewTab === 'video' && (built.videos.length ? <VideoSection e={built} /> : <p className="text-muted">—</p>)}
        </aside>
      </div>

      {confirmReset && (
        <ConfirmDialog title={t.admin.reset} body={t.admin.resetConfirm} confirmLabel={t.admin.reset} onCancel={() => setConfirmReset(false)}
          onConfirm={async () => { await explainersRepo.resetEdit(ex.id); setConfirmReset(false); navigate(-1); }} />
      )}
    </div>
  );
}

function VideoEditor({ v, onChange, onRemove }: { v: VideoDraft; onChange: (v: VideoDraft) => void; onRemove: () => void }) {
  const online = useOnline();
  const yt = v.url.trim() ? parseYouTube(v.url) : null;
  const [checking, setChecking] = useState(false);
  // "Check link": fills title and channel from YouTube's public oEmbed when online.
  const check = async () => {
    if (!yt || !online) return;
    setChecking(true);
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${yt.youtubeId}`)}`);
      if (r.ok) {
        const j = (await r.json()) as { title?: string; author_name?: string };
        onChange({ ...v, title: v.title || j.title || '', channel: v.channel || j.author_name || '', start: v.start || formatTimestamp(yt.startSec) });
      }
    } catch { /* offline or blocked: type title and channel by hand */ }
    setChecking(false);
  };
  return (
    <div className="space-y-2 rounded-2xl bg-surface p-3">
      <div className="flex gap-2">
        <input aria-label={t.admin.youtubeLink} placeholder="https://youtu.be/…" inputMode="url" className={field} value={v.url} onChange={(x) => onChange({ ...v, url: x.target.value })} />
        <button onClick={check} disabled={!yt || checking} className="min-h-11 shrink-0 rounded-xl bg-surface-2 px-3 text-sm font-semibold disabled:opacity-40">{t.admin.check}</button>
      </div>
      {v.url.trim() && (yt ? (
        <div className="flex items-center gap-3">
          {online && <Thumb id={yt.youtubeId} className="aspect-video w-28 rounded-lg object-cover" />}
          <span className="text-sm font-semibold text-done">✓ {t.admin.valid}</span>
        </div>
      ) : <p className="text-sm text-danger">{t.admin.invalid}</p>)}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input aria-label={t.admin.title} placeholder={t.admin.title} className={field} value={v.title} onChange={(x) => onChange({ ...v, title: x.target.value })} />
        <input aria-label={t.admin.channel} placeholder={t.admin.channel} className={field} value={v.channel} onChange={(x) => onChange({ ...v, channel: x.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label><span className={label}>{t.admin.startAt}</span><input placeholder="0:00" className={field} value={v.start} onChange={(x) => onChange({ ...v, start: x.target.value })} /></label>
        <label><span className={label}>{t.admin.endAt}</span><input placeholder="1:30" className={field} value={v.end} onChange={(x) => onChange({ ...v, end: x.target.value })} /></label>
      </div>
      <p className="text-xs text-muted">{t.admin.timeHelp}</p>
      <div className="flex gap-2">
        <button onClick={() => onChange({ ...v, isRecommended: true })} aria-pressed={v.isRecommended}
          className={`min-h-11 flex-1 rounded-xl text-sm font-semibold ${v.isRecommended ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{v.isRecommended ? `★ ${t.explainer.recommended}` : t.admin.makeRecommended}</button>
        <button onClick={onRemove} className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-semibold text-danger">{t.admin.removeVideo}</button>
      </div>
    </div>
  );
}

function ExercisePick({ label: l, value, exclude, onChange }: { label: string; value?: string; exclude: string; onChange: (id: string | undefined) => void }) {
  const all = useExercises();
  const [q, setQ] = useState('');
  const current = all?.find((x) => x.id === value);
  const matches = q.trim().length >= 2 ? (all ?? []).filter((x) => !x.deletedAt && x.id !== exclude && x.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  return (
    <div>
      <span className={label}>{l}</span>
      {current ? (
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate rounded-xl bg-surface-2 px-3 py-2.5">{current.name}</span>
          <button onClick={() => onChange(undefined)} aria-label={`${l}: ${t.admin.none}`} className="size-11 rounded-xl bg-surface-2">✕</button>
        </div>
      ) : (
        <>
          <input aria-label={l} placeholder={t.admin.searchExercise} className={field} value={q} onChange={(x) => setQ(x.target.value)} />
          {matches.length > 0 && (
            <ul className="mt-1 rounded-xl bg-surface-2">
              {matches.map((m) => <li key={m.id}><button onClick={() => { onChange(m.id); setQ(''); }} className="min-h-11 w-full px-3 text-left">{m.name}</button></li>)}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
