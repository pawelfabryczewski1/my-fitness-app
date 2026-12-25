import { useState } from 'react';
import { workOf } from '../../domain/quests/count';
import { isRun } from '../../domain/running/pace';
import type { Exercise, ID, SetLog, WorkoutSession } from '../../domain/types';
import { t } from '../../i18n/en';
import { Sheet } from '../../ui/Sheet';
import { Stepper } from '../../ui/Stepper';
import { label, main, NumberInput } from './parts';

const tq = t.quests;
export type Correction = Pick<WorkoutSession, 'sets' | 'counts'>;

/** Correct what was done: the reps of each set, the rounds of an AMRAP, and a total for exercises done on a timer. */
export function CorrectSheet({ s, exMap, onSave, onClose }: { s: WorkoutSession; exMap: Map<ID, Exercise>; onSave: (c: Correction) => unknown; onClose: () => void }) {
  const [sets, setSets] = useState(s.sets);
  const [counts, setCounts] = useState<Record<ID, number | undefined>>(s.counts ?? {});
  const amrap = (x: SetLog) => s.circuitSnapshot?.blocks?.[x.blockIndex]?.format?.type === 'amrap';
  const change = (i: number, patch: Partial<SetLog>) => setSets(sets.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const rows = sets.map((x, i) => ({ x, i })).filter(({ x }) => x.status === 'completed');
  const known = new Map<ID, typeof rows>();
  for (const r of rows) if (!amrap(r.x) && r.x.reps !== undefined) known.set(r.x.exerciseId, [...(known.get(r.x.exerciseId) ?? []), r]);
  const unknown = [...workOf({ ...s, sets })].filter(([id, w]) => w.unknown > 0 && !isRun(exMap.get(id))).map(([id]) => id);
  const name = (id: ID) => exMap.get(id)?.name ?? '—';
  const save = async () => {
    const typed = Object.fromEntries(Object.entries(counts).filter((e): e is [ID, number] => e[1] !== undefined));
    await onSave({ sets, counts: Object.keys(typed).length ? typed : undefined });
    onClose();
  };
  return (
    <Sheet title={tq.correctTitle} onClose={onClose} footer={<button onClick={() => void save()} className={`${main} mb-3`}>{tq.save}</button>}>
      <div className="space-y-5 pb-4">
        <p className="text-[15px] text-muted">{tq.correctHint}</p>
        {rows.filter(({ x }) => amrap(x)).map(({ x, i }) => (
          <section key={i}><h3 className="font-semibold">{s.circuitSnapshot.blocks[x.blockIndex].name}</h3><Stepper label={tq.rounds} value={x.rounds ?? 0} max={99} onChange={(n) => change(i, { rounds: n || undefined })} /></section>
        ))}
        {[...known].map(([id, list]) => (
          <section key={id}>
            <h3 className="mb-1 font-semibold">{name(id)}</h3>
            <div className="space-y-2">{list.map(({ x, i }, k) => <Stepper key={i} label={tq.set(k + 1, x.side && tq.side[x.side])} value={x.reps ?? 0} max={999} onChange={(reps) => change(i, { reps })} />)}</div>
          </section>
        ))}
        {unknown.length > 0 && (
          <section className="space-y-3">
            <p className="text-sm text-muted">{tq.correctTotalHint}</p>
            {unknown.map((id) => <div key={id}><label className={label} htmlFor={`ct-${id}`}>{tq.correctTotal(name(id))}</label><NumberInput id={`ct-${id}`} value={counts[id]} max={10_000} placeholder={tq.askField} onChange={(n) => setCounts({ ...counts, [id]: n })} /></div>)}
          </section>
        )}
      </div>
    </Sheet>
  );
}
