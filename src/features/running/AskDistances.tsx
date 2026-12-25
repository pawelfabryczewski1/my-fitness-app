import { useState } from 'react';
import { averages, formatTime, kmText, parseKm, runResult } from '../../domain/running/pace';
import { measured } from '../../domain/running/runs';
import type { Exercise, SetLog } from '../../domain/types';
import { t } from '../../i18n/en';

const tr = t.running;

/** On the summary of a workout with Free Run in it: how far was each run? Leaving it empty is fine. */
export function AskDistances({ sets, exMap, onChange }: { sets: SetLog[]; exMap: Map<string, Exercise>; onChange: (sets: SetLog[]) => void }) {
  const rows = measured(sets, exMap);
  if (!rows.length) return null;
  return (
    <section className="mt-4 rounded-2xl bg-surface p-4">
      <h2 className="text-lg leading-tight font-bold">{tr.askTitle}</h2>
      <p className="mt-1 text-[15px] text-muted">{tr.askHint}</p>
      <div className="mt-3 space-y-3">
        {rows.map(({ x, i }, n) => <Ask key={i} id={`ask-km-${i}`} label={rows.length > 1 ? `${tr.setName(n + 1)}: ${tr.distanceLabel}` : tr.distanceLabel} x={x} onChange={(distanceM) => onChange(sets.map((y, k) => (k === i ? { ...y, distanceM } : y)))} />)}
      </div>
    </section>
  );
}

function Ask({ id, label, x, onChange }: { id: string; label: string; x: SetLog; onChange: (m: number | undefined) => void }) {
  const [text, setText] = useState(kmText(x.distanceM));
  const { error } = parseKm(text);
  const r = runResult(x.distanceM, x.actualDurationMs);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-muted">{label}</label>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" placeholder="0" value={text} aria-invalid={!!error} aria-describedby={`${id}-hint`}
        onChange={(e) => { setText(e.target.value); onChange(parseKm(e.target.value).distanceM); }}
        className={`h-12 w-full rounded-xl border bg-bg px-3 text-center text-lg font-bold tabular-nums ${error ? 'border-danger' : 'border-line'}`} />
      <p id={`${id}-hint`} role={error ? 'alert' : undefined} className={`mt-1 text-sm tabular-nums ${error ? 'font-semibold text-danger' : 'text-muted'}`}>
        {error ? tr.distanceError : [x.actualDurationMs && formatTime(x.actualDurationMs / 1000), r && averages(r)].filter(Boolean).join(' · ')}
      </p>
    </div>
  );
}
