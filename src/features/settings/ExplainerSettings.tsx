import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { currentExplainer, exportExplainerEdits, exportSuggestions, importExplainerEdits, importSuggestions, suggestionsRepo, useSuggestions } from '../../data/explainers';
import { db } from '../../data/db';
import { settingsRepo } from '../../data/repositories';
import { formatTimestamp } from '../../domain/explainer/explainer';
import type { ExplainerSuggestion, Settings } from '../../domain/types';
import { t } from '../../i18n/en';
import { shareOrDownload } from '../../ui/shareFile';
import { useAccess, useCan } from '../../access/session';

async function readJson(file: File | undefined): Promise<unknown> {
  if (!file) throw new Error('no file');
  return JSON.parse(await file.text());
}

function FilePick({ label, onFile }: { label: string; onFile: (f: File | undefined) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button onClick={() => ref.current?.click()} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{label}</button>
      <input ref={ref} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
    </>
  );
}

function SuggestionRow({ s, admin }: { s: ExplainerSuggestion; admin: boolean }) {
  const navigate = useNavigate();
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const approve = async () => {
    setErr('');
    if (s.kind === 'correction') {
      await suggestionsRepo.setStatus(s.id, 'approved', note);
      const ex = await db.exercises.get(s.exerciseId);
      if (ex) navigate(ex.isCustom ? `/library/${ex.id}/explainer` : `/admin/explainers/${ex.id}`);
      return;
    }
    const ex = await db.exercises.get(s.exerciseId);
    if (!ex) { setErr(t.admin.badFile); return; }
    try { await suggestionsRepo.approveVideo(s, await currentExplainer(ex), ex); }
    catch { setErr(t.admin.videoFull); }
  };
  return (
    <li className="space-y-1 border-b border-line py-3">
      <div className="font-semibold">{s.exerciseName} · {s.kind === 'video' ? t.suggest.kindVideo : t.suggest.kindCorrection}</div>
      {s.video && (
        <div className="text-sm">
          <a href={s.video.url} target="_blank" rel="noopener noreferrer" className="text-accent underline">{s.video.title}</a>
          {s.video.channel ? ` · ${s.video.channel}` : ''}
          {s.video.startSec || s.video.endSec ? ` · ${formatTimestamp(s.video.startSec) || '0:00'}–${formatTimestamp(s.video.endSec)}` : ''}
        </div>
      )}
      {s.text && <p className="text-sm">{s.text}</p>}
      <div className="text-sm text-muted">{t.suggest.status[s.status]}{s.reviewNote ? ` · ${s.reviewNote}` : ''}</div>
      {admin && s.status === 'submitted' && (
        <div className="space-y-2 pt-1">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.admin.reviewNote} aria-label={t.admin.reviewNote}
            className="h-11 w-full rounded-xl border border-line bg-bg px-3 placeholder:text-muted" />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={approve} className="min-h-12 rounded-xl bg-done font-semibold text-on-done">{s.kind === 'correction' ? `${t.admin.approve} · ${t.admin.openEditor}` : t.admin.approve}</button>
            <button onClick={() => suggestionsRepo.setStatus(s.id, 'rejected', note)} className="min-h-12 rounded-xl bg-surface-2 font-semibold text-danger">{t.admin.reject}</button>
          </div>
          {err && <p className="text-sm text-danger" role="alert">{err}</p>}
        </div>
      )}
    </li>
  );
}

/** Everyone: your own explainer suggestions and sharing them with the admin. */
export function MySuggestions() {
  const all = useSuggestions();
  const mine = (all ?? []).filter((s) => !s.received);
  return (
    <div className="px-4 pb-3">
      {mine.length === 0 ? <p className="py-3 text-muted">{t.suggest.none}</p> : <ul>{mine.map((s) => <SuggestionRow key={s.id} s={s} admin={false} />)}</ul>}
      {mine.length > 0 && <button onClick={async () => shareOrDownload(await exportSuggestions(), 'levelapp-suggestions.json')} className="mt-3 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.suggest.share}</button>}
    </div>
  );
}

/** Admin mode switch, edit files and the review queue. */
export function AdminSection({ settings }: { settings: Settings }) {
  const navigate = useNavigate();
  const all = useSuggestions();
  const [msg, setMsg] = useState('');
  const queue = (all ?? []).filter((s) => s.status === 'submitted');
  // With accounts, the role's permissions decide; without, the Admin mode switch on this device.
  const accounts = useAccess((s) => s.gate) !== 'local';
  const canJourneys = useCan('journeys.edit');
  const canMedia = useCan(['exercises.upload_media', 'media.upload_images', 'media.upload_videos']);
  const canEdit = useCan('exercises.edit');
  const on = accounts ? canMedia || canEdit : !!settings.adminMode;
  const done = (all ?? []).filter((s) => s.status !== 'submitted').slice(0, 20);
  return (
    <div className="space-y-3 px-4 pb-4">
      {!accounts && <label className="flex min-h-14 items-center justify-between gap-3 border-b border-line">
        <span><span className="block text-[17px]">{t.admin.mode}</span><span className="block text-sm text-muted">{t.admin.modeHelp}</span></span>
        <input type="checkbox" checked={!!settings.adminMode} onChange={(e) => settingsRepo.update({ adminMode: e.target.checked })} className="size-7 shrink-0 accent-[var(--color-accent)]" />
      </label>}
      {on && (
        <>
          {(!accounts || canMedia) && <>
          <h3 className="pt-2 font-semibold">{t.media.libraryTitle}</h3>
          <p className="text-sm text-muted">{t.media.libraryHelp}</p>
          <button onClick={() => navigate('/admin/media')} className="min-h-12 w-full rounded-xl bg-accent font-semibold text-on-accent">{t.media.libraryOpen}</button>
          </>}
          {canJourneys && <><h3 className="pt-2 font-semibold">{t.guided.admin.title}</h3><button onClick={() => navigate('/admin/journeys')} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.guided.manage}</button></>}
          <h3 className="pt-2 font-semibold">{t.admin.suggestions} {queue.length > 0 && <span className="ml-1 rounded-full bg-accent px-2 text-sm text-on-accent">{t.admin.pending(queue.length)}</span>}</h3>
          <FilePick label={t.admin.importSuggestions} onFile={async (f) => {
            try { setMsg(t.admin.imported(await importSuggestions(await readJson(f)))); } catch { setMsg(t.admin.badFile); }
          }} />
          {queue.length > 0 && <ul>{queue.map((s) => <SuggestionRow key={s.id} s={s} admin />)}</ul>}
          {done.length > 0 && <ul className="opacity-80">{done.map((s) => <SuggestionRow key={s.id} s={s} admin />)}</ul>}
          <h3 className="pt-3 font-semibold">{t.admin.exportEdits}</h3>
          <p className="text-sm text-muted">{t.admin.exportEditsHelp}</p>
          <button onClick={async () => shareOrDownload(await exportExplainerEdits(), 'levelapp-explainer-edits.json')} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{t.admin.exportEdits}</button>
          <FilePick label={t.admin.importEdits} onFile={async (f) => {
            try { setMsg(t.admin.importedEdits(await importExplainerEdits(await readJson(f)))); } catch { setMsg(t.admin.badFile); }
          }} />
        </>
      )}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}
