import { useRef, useState } from 'react';
import { ACCEPT, exportLibraryFile, importLibraryFile, type FileFormat } from '../../data/tableTransfer';
import { TableError } from '../../domain/table/headers';
import { t } from '../../i18n/en';
import { shareBlob } from '../../ui/shareFile';
import { FormatPicker } from './FormatPicker';
import { ProblemList } from './CircuitTransfer';

export function LibraryTransfer() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string; problems?: string[] } | null>(null);
  const [format, setFormat] = useState<FileFormat>('xlsx');
  const fileRef = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    const { blob, name, count } = await exportLibraryFile(format);
    await shareBlob(blob, name);
    setMsg({ ok: true, text: format === 'json' ? t.settings.exported(count) : t.fileFormat.exportedAll(count) });
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await importLibraryFile(f);
      setMsg({ ok: true, text: t.settings.imported(r.added, r.updated, r.favorites) });
    } catch (e) {
      if (e instanceof TableError) setMsg({ ok: false, text: t.fileFormat.sheetProblems, problems: e.problems });
      else setMsg({ ok: false, text: t.settings.importFailed });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="px-4">
      <p className="text-sm text-muted">{t.settings.libraryHelp}</p>
      <FormatPicker value={format} onChange={setFormat} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={doExport} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.settings.exportLibrary}</button>
        <button onClick={() => fileRef.current?.click()} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.settings.importLibrary}</button>
      </div>
      <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => doImport(e.target.files?.[0])} />
      {msg && (
        <div role="status" className={`mt-2 ${msg.ok ? 'text-done' : 'rounded-xl border border-danger/60 p-3 text-danger'}`}>
          <p className={msg.ok ? '' : 'font-semibold'}>{msg.text}</p>
          {msg.problems && <ProblemList problems={msg.problems} />}
        </div>
      )}
    </div>
  );
}
