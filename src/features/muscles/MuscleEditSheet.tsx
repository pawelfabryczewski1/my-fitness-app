import { useState } from 'react';
import { exercisesRepo } from '../../data/repositories';
import { REGIONS, type Role } from '../../domain/muscles/taxonomy';
import type { Exercise, MuscleKey } from '../../domain/types';
import { t } from '../../i18n/en';
import { toast } from '../../state/toastStore';
import { muscleLabel } from '../../ui/labels';
import { Sheet } from '../../ui/Sheet';
import { useGroups } from './useGroups';

const tm = t.muscles;
const CHOICES: (Role | undefined)[] = [undefined, 'secondary', 'primary'];

/** None, helper or main for every muscle of one exercise. */
export function MuscleEditSheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const groups = useGroups();
  const [primary, setPrimary] = useState<MuscleKey[]>(ex.primaryMuscles);
  const [secondary, setSecondary] = useState<MuscleKey[]>(ex.secondaryMuscles);
  // The order says which muscle comes first, so a muscle keeps its place unless its role changes.
  const set = (m: MuscleKey, role: Role | undefined) => {
    const put = (list: MuscleKey[], on: boolean) => (on ? (list.includes(m) ? list : [...list, m]) : list.filter((x) => x !== m));
    setPrimary(put(primary, role === 'primary'));
    setSecondary(put(secondary, role === 'secondary'));
  };
  const save = async () => { await exercisesRepo.setMuscles(ex.id, primary, secondary); toast(tm.editSaved(ex.name)); onClose(); };
  const reset = async () => { await exercisesRepo.resetMuscles(ex.id); toast(tm.editWasReset(ex.name)); onClose(); };
  return (
    <Sheet title={tm.editTitle(ex.name)} onClose={onClose} footer={(
      <div className="space-y-2 pb-2">
        {!primary.length && <p role="alert" className="text-danger">{tm.editNeedsMain}</p>}
        <button onClick={save} disabled={!primary.length} className="min-h-14 w-full rounded-2xl bg-accent text-lg font-bold text-on-accent disabled:opacity-40">{tm.editSave}</button>
      </div>
    )}>
      <p className="mb-2 text-[15px] text-muted">{tm.editHelp}</p>
      {REGIONS.map((region) => {
        const muscles = groups.filter((g) => g.region === region).flatMap((g) => g.muscles);
        return muscles.length > 0 && (
          <section key={region} className="mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{tm.regions[region]}</h3>
            <ul>
              {muscles.map((m) => {
                const now = primary.includes(m) ? 'primary' : secondary.includes(m) ? 'secondary' : undefined;
                const name = muscleLabel(m) === m ? groups.find((g) => g.muscles.includes(m))!.name : muscleLabel(m);
                return (
                  <li key={m} className="flex flex-wrap items-center justify-between gap-x-3 border-b border-line py-1.5">
                    <span className="min-w-0 flex-1 basis-32 text-[17px]">{name}</span>
                    <span role="group" aria-label={name} className="grid shrink-0 grid-cols-3 gap-1 rounded-xl bg-bg p-1">
                      {CHOICES.map((c) => (
                        <button key={c ?? 'none'} type="button" aria-pressed={now === c} onClick={() => set(m, c)}
                          className={`min-h-11 min-w-16 rounded-lg px-2 text-[15px] font-semibold ${now !== c ? 'text-muted' : c === 'primary' ? 'bg-accent text-on-accent' : 'bg-surface-2 text-text'}`}>{c ? tm.roles[c] : tm.editNone}</button>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {ex.musclesEdited && <button onClick={reset} className="mb-4 min-h-12 w-full rounded-xl bg-surface-2 font-semibold">{tm.editReset}</button>}
    </Sheet>
  );
}
