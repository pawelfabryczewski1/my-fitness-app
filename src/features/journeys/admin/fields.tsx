import type { ReactNode } from 'react';
import type { Condition, JourneyDefinition } from '../../../domain/journey/engine/types';
import type { Difficulty } from '../../../domain/types';
import { LEVELS } from '../../../domain/circuit/profile';
import { t } from '../../../i18n/en';
import { Stepper } from '../../../ui/Stepper';

const a = t.guided.admin;

export const input = 'h-12 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[17px]';
export const small = 'min-h-11 rounded-xl bg-surface-2 px-3 font-semibold disabled:opacity-40';

export const Labelled = ({ label, children }: { label: string; children: ReactNode }) => <label className="block min-w-0"><span className="mb-1 block text-sm font-semibold text-muted">{label}</span>{children}</label>;
export const Group = ({ label, children }: { label: string; children: ReactNode }) => <div role="group" aria-label={label}><span className="mb-1 block text-sm font-semibold text-muted">{label}</span>{children}</div>;
export function Select<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className={input}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}
export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center gap-3">
      <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
      <input type="checkbox" className="size-6 shrink-0 accent-[var(--color-accent)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
/** A number that may be empty while typing. */
export function NumberInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return <input aria-label={label} type="number" step="any" inputMode="decimal" className={input} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))} />;
}
export const levelOptions: [Difficulty, string][] = LEVELS.map((l) => [l, t.difficulty[l]]);

export function Moves({ name, i, n, onMove, onRemove }: { name: string; i: number; n: number; onMove: (by: number) => void; onRemove: () => void }) {
  const b = 'flex size-11 shrink-0 items-center justify-center text-xl disabled:opacity-30';
  return (
    <span className="flex shrink-0">
      <button type="button" disabled={i === 0} onClick={() => onMove(-1)} aria-label={`${a.up}: ${name}`} className={`${b} text-muted`}>↑</button>
      <button type="button" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`${a.down}: ${name}`} className={`${b} text-muted`}>↓</button>
      <button type="button" onClick={onRemove} aria-label={`${a.remove}: ${name}`} className={`${b} text-danger`}>✕</button>
    </span>
  );
}
export const moved = <T,>(list: T[], i: number, by: number): T[] => { const out = [...list]; [out[i], out[i + by]] = [out[i + by], out[i]]; return out; };
export const replaced = <T,>(list: T[], i: number, x: T): T[] => list.map((y, k) => (k === i ? x : y));

/** Conditions that all have to hold: a test result, a number of workouts or a level. */
export function Conditions({ value, onChange, d, workouts }: { value: Condition[]; onChange: (c: Condition[]) => void; d: JourneyDefinition; /** Counting workouts makes sense only inside a challenge. */ workouts: boolean }) {
  const areas = [...new Set(d.tests.flatMap((x) => (x.area ? [x.area] : [])))];
  const types: [Condition['type'], string][] = [
    ...(d.tests.length ? [['test', a.condition.test] as [Condition['type'], string]] : []),
    ...(workouts ? [['workouts', a.condition.workouts] as [Condition['type'], string]] : []),
    ...(areas.length ? [['level', a.condition.level] as [Condition['type'], string]] : []),
  ];
  if (d.tests.length > 1) types.push(['improved', a.condition.improved]);
  const make = (type: Condition['type']): Condition => (type === 'workouts' ? { type, count: 4 } : type === 'improved' ? { type, count: 1 } : type === 'level' ? { type, area: areas[0], level: 'intermediate' } : { type: 'test', testId: d.tests[0].id, target: NaN });
  return (
    <div className="space-y-2">
      {value.map((c, i) => {
        const set = (x: Condition) => onChange(replaced(value, i, x));
        const test = c.type === 'test' ? d.tests.find((x) => x.id === c.testId) : undefined;
        return (
          <div key={i} className="space-y-2 rounded-xl bg-surface-2 p-2">
            <div className="flex gap-2">
              <Select label={a.conditions} value={c.type} onChange={(type) => set(make(type))} options={types.some(([k]) => k === c.type) ? types : [...types, [c.type, a.condition[c.type as 'test'] ?? c.type]]} />
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={a.remove} className="flex size-12 shrink-0 items-center justify-center text-xl text-danger">✕</button>
            </div>
            {c.type === 'test' && (
              <div className="grid grid-cols-[1fr_7rem] gap-2">
                <Select label={a.tests} value={test ? c.testId : ''} onChange={(testId) => set({ ...c, testId, target: d.tests.find((x) => x.id === testId)?.kind === 'skill' ? 1 : c.target })} options={[...(test ? [] : [['', '…'] as [string, string]]), ...d.tests.map((x): [string, string] => [x.id, x.name || '…'])]} />
                {test?.kind !== 'skill' && <span className="flex items-center gap-1"><NumberInput label={`${t.guided.target} ${test?.unit ?? ''}`} value={c.target} onChange={(target) => set({ ...c, target })} /><span className="shrink-0 text-sm text-muted">{test?.unit}</span></span>}
              </div>
            )}
            {c.type === 'workouts' && <div className="[&_button]:bg-surface"><Stepper label={a.condition.workouts} value={c.count} min={1} max={100} onChange={(count) => set({ ...c, count })} /></div>}
            {c.type === 'improved' && <div className="[&_button]:bg-surface"><Stepper label={a.condition.improved} value={c.count} min={1} max={Math.max(1, d.tests.length)} onChange={(count) => set({ ...c, count })} /></div>}
            {c.type === 'level' && (
              <div className="grid grid-cols-2 gap-2">
                <Select label={a.area} value={c.area} onChange={(area) => set({ ...c, area })} options={areas.map((x) => [x, t.guided.areas[x]])} />
                <Select label={a.level} value={c.level} onChange={(level) => set({ ...c, level })} options={levelOptions} />
              </div>
            )}
          </div>
        );
      })}
      {types.length ? <button type="button" onClick={() => onChange([...value, make(types[0][0])])} className={small}>{a.addCondition}</button> : <p className="text-sm text-muted">{a.noTests}</p>}
    </div>
  );
}
