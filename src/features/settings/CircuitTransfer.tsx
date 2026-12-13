import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../data/db';
import { exportCircuits, importCircuits, MissingExercisesError } from '../../data/circuitTransfer';
import type { MissingExercise } from '../../domain/circuit/circuitFile';
import { shareOrDownload } from '../../ui/shareFile';
import { t } from '../../i18n/en';

type Msg = { ok: true; text: string } | { ok: false; text: string; missing?: MissingExercise[] };

export function CircuitTransfer() {
  const circuits = useLiveQuery(async () => (await db.circuits.toArray()).filter((c) => !c.deletedAt && !c.isDraft).sort((a, b) => a.name.localeCompare(b.name)), []);
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<Msg | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const list = circuits ?? [];
  const chosen = list.filter((c) => !unticked.has(c.id));

  const toggle = (id: string) => setUnticked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const doExport = async () => {
    const { file, count } = await exportCircuits(chosen.map((c) => c.id));
    const name = count === 1 ? `workout-${chosen[0].name.replace(/[^\w-]+/g, '_')}.json` : `fitness-workouts-${new Date().toISOString().slice(0, 10)}.json`;
    await shareOrDownload(file, name);
    setMsg({ ok: true, text: t.circuitTransfer.exported(count) });
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      let data: unknown;
      try { data = JSON.parse(await f.text()); } catch { throw new Error('json'); }
      const r = await importCircuits(data);
      setMsg({ ok: true, text: t.circuitTransfer.imported(r.names) });
    } catch (e) {
      if (e instanceof MissingExercisesError) setMsg({ ok: false, text: t.circuitTransfer.missingTitle, missing: e.missing });
      else setMsg({ ok: false, text: t.circuitTransfer.notAFile });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="px-4">
      <p className="text-sm text-muted">{t.circuitTransfer.help}</p>
      {list.length > 0 && (
        <>
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted">{t.circuitTransfer.selected(chosen.length, list.length)}</span>
            <button className="min-h-10 px-2 font-semibold text-accent" onClick={() => setUnticked(chosen.length === list.length ? new Set(list.map((c) => c.id)) : new Set())}>
              {chosen.length === list.length ? t.circuitTransfer.none : t.circuitTransfer.all}
            </button>
          </div>
          <ul className="mt-1 max-h-72 overflow-y-auto rounded-xl bg-surface-2">
            {list.map((c) => (
              <li key={c.id}>
                <label className="flex min-h-12 items-center gap-3 px-3">
                  <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={!unticked.has(c.id)} onChange={() => toggle(c.id)} />
                  <span className="truncate">{c.name}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={doExport} disabled={chosen.length === 0} className="min-h-12 rounded-xl bg-surface-2 font-semibold disabled:opacity-40">{t.circuitTransfer.export}</button>
        <button onClick={() => fileRef.current?.click()} className="min-h-12 rounded-xl bg-surface-2 font-semibold">{t.circuitTransfer.import}</button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => doImport(e.target.files?.[0])} />
      {msg && (
        <div role="status" className={`mt-2 ${msg.ok ? 'text-done' : 'rounded-xl border border-red-400/60 p-3 text-red-400'}`}>
          <p className={msg.ok ? '' : 'font-semibold'}>{msg.text}</p>
          {!msg.ok && msg.missing && (
            <>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-text">
                {msg.missing.map((m) => <li key={m.name}><b>{m.name}</b> <span className="text-muted">({t.circuitTransfer.usedIn} {m.circuits.join(', ')})</span></li>)}
              </ul>
              <p className="mt-2 text-sm text-muted">{t.circuitTransfer.missingHelp}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
