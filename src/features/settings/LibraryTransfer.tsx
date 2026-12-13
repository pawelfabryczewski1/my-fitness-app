import { useRef, useState } from 'react';
import { exportLibrary, importLibrary } from '../../data/libraryTransfer';
import { t } from '../../i18n/en';

export function LibraryTransfer() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    const { file, count } = await exportLibrary();
    const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
    const name = `fitness-library-${new Date().toISOString().slice(0, 10)}.json`;
    // iPhone: the share sheet lets you save to Files or AirDrop it.
    const asFile = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [asFile] })) {
      try { await navigator.share({ files: [asFile] }); setMsg({ ok: true, text: t.settings.exported(count) }); return; } catch { /* cancelled: fall back to download */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setMsg({ ok: true, text: t.settings.exported(count) });
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await importLibrary(JSON.parse(await f.text()));
      setMsg({ ok: true, text: t.settings.imported(r.added, r.updated, r.favorites) });
    } catch {
      setMsg({ ok: false, text: t.settings.importFailed });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <section className="px-4 pt-8">
      <h2 className="text-lg font-semibold">{t.settings.library}</h2>
      <p className="mt-1 text-sm text-muted">{t.settings.libraryHelp}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={doExport} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.settings.exportLibrary}</button>
        <button onClick={() => fileRef.current?.click()} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.settings.importLibrary}</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => doImport(e.target.files?.[0])} />
      {msg && <p className={`mt-2 ${msg.ok ? 'text-done' : 'text-red-400'}`} role="status">{msg.text}</p>}
    </section>
  );
}
