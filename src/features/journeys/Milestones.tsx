import { useState } from 'react';
import { ulid } from 'ulid';
import type { JourneyMilestone } from '../../domain/types';
import type { MilestoneState } from '../../domain/journey/journey';
import { t } from '../../i18n/en';
import { Stepper } from '../../ui/Stepper';

export const milestoneName = (m: MilestoneState) => (m.own ? m.own.name : m.kind === 'part' ? t.journeys.milestones.part(m.pct!) : m.kind === 'first' ? t.journeys.milestones.first : t.journeys.milestones.finish);

/** Add, change and remove your own milestones. */
export function MilestonesEditor({ value, onChange }: { value: JourneyMilestone[]; onChange: (m: JourneyMilestone[]) => void }) {
  const [name, setName] = useState('');
  const [count, setCount] = useState(0);
  const m = t.journeys.milestones;
  const add = () => {
    if (!name.trim()) return;
    onChange([...value, { id: ulid(), name: name.trim(), workouts: count || undefined }]);
    setName('');
    setCount(0);
  };
  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-3 divide-y divide-line rounded-2xl bg-surface-2">
          {value.map((x) => (
            <li key={x.id} className="flex min-h-14 items-center gap-2 pl-4">
              <span className="min-w-0 flex-1 py-1"><span className="block font-semibold break-words">{x.name}</span><span className="block text-sm text-muted">{x.workouts ? m.after(x.workouts) : m.byHand}</span></span>
              <button type="button" onClick={() => onChange(value.filter((y) => y.id !== x.id))} aria-label={`${m.remove}: ${x.name}`} className="flex size-12 shrink-0 items-center justify-center text-xl text-danger">✕</button>
            </li>
          ))}
        </ul>
      )}
      <form className="space-y-3 rounded-2xl border border-line p-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={m.placeholder} aria-label={m.name} className="h-12 w-full rounded-xl border border-line bg-bg px-3 text-[17px]" />
        <Stepper label={m.when} value={count} min={0} max={500} onChange={setCount} format={(n) => (n ? m.workouts(n) : m.tick)} />
        <button disabled={!name.trim()} className="min-h-12 w-full rounded-xl bg-surface-2 font-semibold disabled:opacity-40">{m.add}</button>
      </form>
    </div>
  );
}
