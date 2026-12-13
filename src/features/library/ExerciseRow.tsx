import { Link } from 'react-router-dom';
import type { Equipment, Exercise } from '../../domain/types';
import { ExerciseAnimation } from '../../animation/ExerciseAnimation';
import { muscleLabel } from '../../ui/labels';

export function ExerciseRow({ ex, equipmentByKey }: { ex: Exercise; equipmentByKey: Map<string, Equipment> }) {
  const eq = ex.equipmentKeys.map((k) => equipmentByKey.get(k)?.label ?? k).join(' · ');
  return (
    <li>
      <Link to={`/library/${ex.id}`} className="flex min-h-[76px] items-center gap-3 border-b border-line px-4 py-2 active:bg-surface">
        <div className="size-16 shrink-0 rounded-xl bg-surface p-1">
          <ExerciseAnimation exercise={ex} size="thumb" className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{ex.name}</div>
          <div className="truncate text-sm text-muted">
            {ex.primaryMuscles.slice(0, 2).map(muscleLabel).join(', ')}
            {eq ? ` · ${eq}` : ''}
          </div>
        </div>
        {ex.isFavorite && <span className="text-xl text-accent" aria-label="Favourite">★</span>}
      </Link>
    </li>
  );
}
