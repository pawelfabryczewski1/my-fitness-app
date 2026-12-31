import { useMemo, useState } from 'react';
import { lastPerformanceMap } from '../../domain/history/stats';
import { parseKg, setWeight, weightRows, type WeightRow } from '../../domain/history/weights';
import type { Exercise, SetLog, WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';

const tw = t.weights;

/**
 * The kg of every exercise with a weight, on the summary and in History. Nothing is filled in by itself:
 * last time's weight is one tap away, but only what the person enters is stored.
 */
export function WeightLog({ s, sessions, exMap, onChange }: { s: Pick<WorkoutSession, 'id' | 'sets'>; sessions: WorkoutSession[]; exMap: Map<string, Exercise>; onChange: (sets: SetLog[]) => void }) {
  const rows = weightRows(s.sets, exMap);
  const last = useMemo(() => lastPerformanceMap(sessions.filter((x) => x.id !== s.id)), [sessions, s.id]);
  if (!rows.length) return null;
  const filled = rows.filter((r) => r.kg).length;
  return (
    <details className="group mt-4 rounded-2xl bg-surface px-4 py-1 pc:max-w-3xl">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><span className="block text-lg leading-tight font-semibold">{tw.title}</span><span className="block text-sm text-muted">{tw.filled(filled, rows.length)}</span></span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-90">›</span>
      </summary>
      <p className="text-[15px] text-muted">{tw.hint}</p>
      <ul className="divide-y divide-line pb-2">
        {rows.map((r) => <Row key={r.exerciseId} r={r} name={exMap.get(r.exerciseId)?.name ?? '—'} last={last.get(r.exerciseId)?.weightKg} onSet={(kg) => onChange(setWeight(s.sets, r.exerciseId, kg))} />)}
      </ul>
    </details>
  );
}

function Row({ r, name, last, onSet }: { r: WeightRow; name: string; last?: number; onSet: (kg: number | undefined) => void }) {
  const mixed = r.kg && r.kg[0] !== r.kg[1];
  const [text, setText] = useState(r.kg && !mixed ? String(r.kg[0]) : '');
  const { error } = parseKg(text);
  const id = `kg-${r.exerciseId}`;
  const change = (v: string) => {
    setText(v);
    const p = parseKg(v);
    if (!p.error) onSet(p.kg);
  };
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="min-w-0 flex-1"><span className="block leading-tight font-semibold">{name}</span><span className="block text-sm text-muted">{t.history.sets(r.sets)}</span></label>
        <input id={id} type="text" inputMode="decimal" autoComplete="off" value={text} placeholder={mixed ? `${r.kg![0]}–${r.kg![1]}` : '–'} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => change(e.target.value)} className={`h-12 w-22 shrink-0 rounded-xl border bg-bg px-2 text-center text-lg font-bold tabular-nums ${error ? 'border-danger' : 'border-line'}`} />
        <span className="shrink-0 text-muted">kg</span>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-danger">{tw.error}</p>}
      {last !== undefined && !text && !mixed && <button type="button" onClick={() => change(String(last))} aria-label={`${name}: ${tw.last(last)}`} className="min-h-11 text-[15px] font-semibold text-accent">{tw.last(last)}</button>}
    </li>
  );
}
