import { useRef, useState } from 'react';
import { createBackup, restoreBackup } from '../../data/backup';
import { ConfirmDialog } from '../../ui/Sheet';
import { t } from '../../i18n/en';

const LAST_KEY = 'last-backup-at';

export async function shareOrDownload(json: unknown, name: string): Promise<void> {
  const blob = new Blob([JSON.stringify(json)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') throw e; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function BackupSection() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<unknown>(null);
  const [last, setLast] = useState(() => Number(localStorage.getItem(LAST_KEY)) || 0);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = async () => {
    try {
      await shareOrDownload(await createBackup(), `fitness-backup-${new Date().toISOString().slice(0, 10)}.json`);
      const n = Date.now();
      localStorage.setItem(LAST_KEY, String(n));
      setLast(n);
      setMsg({ ok: true, text: t.backup.saved });
    } catch {
      setMsg(null);
    }
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    try { setPending(JSON.parse(await f.text())); } catch { setMsg({ ok: false, text: t.backup.failed }); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section className="px-4 pt-8">
      <h2 className="text-lg font-semibold">{t.backup.title}</h2>
      <p className="mt-1 text-sm text-muted">{t.backup.help}</p>
      <p className="mt-1 text-sm text-muted">{last ? t.backup.lastAt(new Date(last).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) : t.backup.never}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={save} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.backup.save}</button>
        <button onClick={() => fileRef.current?.click()} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.backup.restore}</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {msg && <p className={`mt-2 ${msg.ok ? 'text-done' : 'text-red-400'}`} role="status">{msg.text}</p>}
      {pending !== null && (
        <ConfirmDialog title={t.backup.confirmTitle} body={t.backup.confirmBody} confirmLabel={t.backup.restore}
          onCancel={() => setPending(null)}
          onConfirm={async () => {
            const data = pending;
            setPending(null);
            try { const r = await restoreBackup(data); setMsg({ ok: true, text: t.backup.restored(r.circuits, r.sessions) }); } catch { setMsg({ ok: false, text: t.backup.failed }); }
          }} />
      )}
    </section>
  );
}
