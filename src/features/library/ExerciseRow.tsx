import { Link } from 'react-router-dom';
import type { Equipment, Exercise } from '../../domain/types';
import { ExerciseThumb } from '../media/ExerciseVisual';
import { muscleLabel } from '../../ui/labels';
import { speedLine } from '../running/parts';
import { InfoButton } from '../explainer/InfoButton';
import { tour } from '../../ui/tour';

export function ExerciseRow({ ex, equipmentByKey, selected }: { ex: Exercise; equipmentByKey: Map<string, Equipment>; /** Open beside the list (PC). */ selected?: boolean }) {
  const eq = ex.equipmentKeys.map((k) => equipmentByKey.get(k)?.label ?? k).join(' · ');
  return (
    <li className={`flex items-center border-b border-line pr-1 ${selected ? 'bg-surface-2' : ''}`}>
      <Link {...tour('library.item')} to={`/library/${ex.id}`} aria-current={selected || undefined} className="flex min-h-[76px] min-w-0 flex-1 items-center gap-3 py-2 pl-4 active:bg-surface">
        <div className="size-16 shrink-0 rounded-xl bg-surface p-1 [--visual-radius:0.5rem] has-[[data-tall]]:h-20 has-[[data-tall]]:p-0 has-[[data-wide]]:w-24 has-[[data-wide]]:p-0">
          <ExerciseThumb exercise={ex} className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{ex.name}</div>
          {ex.speedKmh && <div className="truncate text-sm font-semibold tabular-nums">{speedLine(ex)}</div>}
          <div className="truncate text-sm text-muted">
            {ex.primaryMuscles.slice(0, 2).map(muscleLabel).join(', ')}
            {eq ? ` · ${eq}` : ''}
          </div>
        </div>
        {ex.isFavorite && <span className="text-xl text-accent" aria-label="Favourite">★</span>}
      </Link>
      <InfoButton exerciseId={ex.id} name={ex.name} />
    </li>
  );
}

/** Row in select mode: tap toggles; the badge shows the order picked. */
export function SelectableExerciseRow({ ex, equipmentByKey, order, onToggle }: { ex: Exercise; equipmentByKey: Map<string, Equipment>; order: number; onToggle: () => void }) {
  const eq = ex.equipmentKeys.map((k) => equipmentByKey.get(k)?.label ?? k).join(' · ');
  const on = order >= 0;
  return (
    <li>
      <button onClick={onToggle} aria-pressed={on}
        className={`flex min-h-[76px] w-full items-center gap-3 border-b border-line px-4 py-2 text-left ${on ? 'bg-surface' : ''}`}>
        <div className="size-16 shrink-0 rounded-xl bg-surface p-1 [--visual-radius:0.5rem] has-[[data-tall]]:h-20 has-[[data-tall]]:p-0 has-[[data-wide]]:w-24 has-[[data-wide]]:p-0">
          <ExerciseThumb exercise={ex} className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{ex.name}</div>
          {ex.speedKmh && <div className="truncate text-sm font-semibold tabular-nums">{speedLine(ex)}</div>}
          <div className="truncate text-sm text-muted">
            {ex.primaryMuscles.slice(0, 2).map(muscleLabel).join(', ')}
            {eq ? ` · ${eq}` : ''}
          </div>
        </div>
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${on ? 'border-accent bg-accent text-on-accent' : 'border-line'}`}>
          {on ? order + 1 : ''}
        </span>
      </button>
    </li>
  );
}
