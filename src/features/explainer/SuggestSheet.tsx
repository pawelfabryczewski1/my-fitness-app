import { useState } from 'react';
import { exportSuggestions, suggestionsRepo } from '../../data/explainers';
import { parseTimestamp, parseYouTube } from '../../domain/explainer/explainer';
import type { Exercise } from '../../domain/types';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { shareOrDownload } from '../../ui/shareFile';
import { useOnline } from '../../ui/useOnline';
import { Thumb } from './sections';

const input = 'h-12 w-full rounded-xl border border-line bg-bg px-3 placeholder:text-muted';

/** "Suggest a video or a correction" for a built-in exercise (exercise request type: Explainer suggestion). */
export function SuggestSheet({ ex, onClose }: { ex: Pick<Exercise, 'id' | 'name'>; onClose: () => void }) {
  const [kind, setKind] = useState<'video' | 'correction'>('video');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [channel, setChannel] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const online = useOnline();
  const yt = url.trim() ? parseYouTube(url) : null;
  const ok = kind === 'video' ? !!yt && !!title.trim() : !!text.trim();

  const save = async () => {
    if (!ok) return;
    await suggestionsRepo.add({
      exercise: ex,
      kind,
      text,
      video: kind === 'video' && yt ? {
        youtubeId: yt.youtubeId, url: url.trim(), title: title.trim(), channel: channel.trim(),
        startSec: parseTimestamp(start) ?? yt.startSec, endSec: parseTimestamp(end), isRecommended: false,
      } : undefined,
    });
    setSaved(true);
  };

  return (
    <Sheet title={`${t.suggest.title} · ${ex.name}`} onClose={onClose}>
      {saved ? (
        <div className="space-y-3 pb-4">
          <p role="status">{t.suggest.saved}</p>
          <button onClick={async () => shareOrDownload(await exportSuggestions(), 'levelapp-suggestions.json')} className="min-h-14 w-full rounded-2xl bg-accent font-bold text-on-accent">{t.suggest.share}</button>
          <button onClick={onClose} className="min-h-12 w-full rounded-2xl bg-surface-2 font-semibold">{t.explainer.close}</button>
        </div>
      ) : (
        <div className="space-y-3 pb-4">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
            {(['video', 'correction'] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`min-h-11 rounded-xl font-semibold ${kind === k ? 'bg-accent text-on-accent' : ''}`}>
                {k === 'video' ? t.suggest.kindVideo : t.suggest.kindCorrection}
              </button>
            ))}
          </div>
          {kind === 'video' ? (
            <>
              <label className="block"><span className="mb-1 block text-sm text-muted">{t.suggest.videoLink}</span>
                <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder="https://youtu.be/…" /></label>
              {url.trim() && !yt && <p className="text-sm text-danger">{t.admin.invalid}</p>}
              {yt && online && <Thumb id={yt.youtubeId} className="aspect-video w-40 rounded-lg object-cover" />}
              <label className="block"><span className="mb-1 block text-sm text-muted">{t.suggest.videoTitle}</span>
                <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
              <label className="block"><span className="mb-1 block text-sm text-muted">{t.suggest.channel}</span>
                <input className={input} value={channel} onChange={(e) => setChannel(e.target.value)} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block"><span className="mb-1 block text-sm text-muted">{t.admin.startAt}</span>
                  <input className={input} value={start} onChange={(e) => setStart(e.target.value)} placeholder="0:00" /></label>
                <label className="block"><span className="mb-1 block text-sm text-muted">{t.admin.endAt}</span>
                  <input className={input} value={end} onChange={(e) => setEnd(e.target.value)} placeholder="1:30" /></label>
              </div>
            </>
          ) : (
            <label className="block"><span className="mb-1 block text-sm text-muted">{t.suggest.note}</span>
              <textarea rows={4} className="w-full rounded-xl border border-line bg-bg p-3 placeholder:text-muted" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.suggest.notePlaceholder} /></label>
          )}
          {kind === 'video' && (
            <label className="block"><span className="mb-1 block text-sm text-muted">{t.suggest.note}</span>
              <input className={input} value={text} onChange={(e) => setText(e.target.value)} /></label>
          )}
          <button onClick={save} disabled={!ok} className="min-h-14 w-full rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-40">{t.suggest.send}</button>
        </div>
      )}
    </Sheet>
  );
}
