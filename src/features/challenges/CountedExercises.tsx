import { useState } from 'react';
import { countedIds, NEEDS_EXERCISES } from '../../domain/quests/count';
import { FAMILY } from '../../domain/quests/families';
import type { Measure } from '../../domain/quests/types';
import type { Exercise, ID } from '../../domain/types';
import { t } from '../../i18n/en';
import { ExercisePicker } from '../builder/ExercisePicker';
import { SectionTitle } from './parts';

const tq = t.quests;
const FIRST = 6;

/** How many exercises count, in words. */
export function countedText(m: Measure): string {
  const ids = countedIds(m);
  return ids ? tq.whichN(ids.size) : tq.whichAll;
}

function Group({ title, ids, counted, exMap, onToggle }: { title: string; ids: ID[]; counted: Set<ID>; exMap: Map<ID, Exercise>; onToggle?: (id: ID) => void }) {
  const [all, setAll] = useState(false);
  const known = ids.filter((id) => exMap.has(id)).sort((a, b) => exMap.get(a)!.name.localeCompare(exMap.get(b)!.name));
  if (!known.length) return null;
  const shown = all || known.length <= FIRST + 2 ? known : known.slice(0, FIRST);
  return (
    <section>
      <div className="flex items-baseline justify-between"><SectionTitle>{title}</SectionTitle>{onToggle && <span className="text-sm text-muted tabular-nums">{tq.of(String(known.filter((id) => counted.has(id)).length), String(known.length))}</span>}</div>
      <ul className="mt-2 divide-y divide-line rounded-2xl bg-surface-2 px-3">
        {shown.map((id) => (
          <li key={id}>
            {onToggle ? (
              <label className="flex min-h-12 items-center gap-3"><input type="checkbox" checked={counted.has(id)} onChange={() => onToggle(id)} className="size-6 shrink-0 accent-[var(--color-accent)]" /><span className={`min-w-0 flex-1 ${counted.has(id) ? 'font-semibold' : 'text-muted'}`}>{exMap.get(id)!.name}</span></label>
            ) : <span className="flex min-h-11 items-center">{exMap.get(id)!.name}</span>}
          </li>
        ))}
        {shown.length < known.length && <li><button type="button" onClick={() => setAll(true)} className="min-h-12 font-semibold text-accent">{tq.showMore(known.length - shown.length)}</button></li>}
      </ul>
    </section>
  );
}

/** The exact exercises that count, also those that look similar but don't. With `onChange` you tick and untick them. */
export function CountedExercises({ m, exMap, onChange }: { m: Measure; exMap: Map<ID, Exercise>; onChange?: (m: Measure) => void }) {
  const [picking, setPicking] = useState(false);
  const counted = countedIds(m) ?? new Set<ID>();
  const families = (m.families ?? []).map((f) => ({ f, ...FAMILY[f] }));
  const inFamily = new Set(families.flatMap((x) => [...x.core, ...x.combo]));
  // A family can call an exercise "not one of ours" that another chosen one counts.
  const not = [...new Set(families.flatMap((x) => x.not))].filter((id) => !inFamily.has(id));
  const added = (m.add ?? []).filter((id) => !inFamily.has(id) && !not.includes(id));
  const toggle = onChange && ((id: ID) => {
    const on = counted.has(id);
    const without = (list: ID[] | undefined) => list?.filter((x) => x !== id) ?? [];
    onChange({ ...m, add: on || inFamily.has(id) ? without(m.add) : [...without(m.add), id], remove: on && inFamily.has(id) ? [...without(m.remove), id] : without(m.remove) });
  });
  const visible = (ids: ID[]) => (onChange ? ids : ids.filter((id) => counted.has(id)));
  return (
    <div className="space-y-5 pb-4">
      <p className="text-muted">{onChange ? tq.whichEdit : counted.size || NEEDS_EXERCISES.includes(m.kind) ? tq.whichHint : tq.whichAll}</p>
      {families.map((x) => <Group key={x.f} title={tq.familyName[x.f]} ids={visible(x.core)} counted={counted} exMap={exMap} onToggle={toggle} />)}
      <Group title={tq.combos} ids={visible([...new Set(families.flatMap((x) => x.combo))])} counted={counted} exMap={exMap} onToggle={toggle} />
      <Group title={tq.added} ids={onChange ? added : (m.add ?? []).filter((id) => !inFamily.has(id))} counted={counted} exMap={exMap} onToggle={toggle} />
      <Group title={tq.looksLike} ids={onChange ? not : not.filter((id) => !counted.has(id))} counted={counted} exMap={exMap} onToggle={toggle} />
      {onChange && <button type="button" onClick={() => setPicking(true)} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tq.addExercises}</button>}
      {picking && <ExercisePicker onCancel={() => setPicking(false)} onAdd={(list) => {
        setPicking(false);
        const ids = list.map((e) => e.id);
        onChange?.({ ...m, add: [...new Set([...(m.add ?? []), ...ids.filter((id) => !inFamily.has(id))])], remove: (m.remove ?? []).filter((id) => !ids.includes(id)) });
      }} />}
    </div>
  );
}
